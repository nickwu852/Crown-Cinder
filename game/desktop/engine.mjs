import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { Chess } from 'chess.js'

const clip = (n, fallback, lo, hi) =>
  Number.isSafeInteger(n) ? Math.min(hi, Math.max(lo, n)) : fallback
const uciMove = /^[a-h][1-8][a-h][1-8][qrbn]?$/

export function parseInfo(line) {
  const parts = /\bdepth (\d+).*?\bmultipv (\d+) score (cp|mate) (-?\d+).*?\bpv (.+)$/.exec(line)
  if (!parts) return
  const [, depth, rank, unit, value, text] = parts
  const score = Number(value)
  const pv = text.trim().split(/\s+/).filter(m => uciMove.test(m)).slice(0, 12)
  if (!pv.length) return
  return {
    rank: +rank, depth: +depth, pv,
    cp: unit === 'mate' ? (Math.sign(score) || -1) * (30000 - Math.abs(score)) : score,
    mate: unit === 'mate' ? score : null
  }
}

export function validatedSearch(input) {
  if (!input || typeof input.fen !== 'string' || input.fen.length > 120 ||
      !/^[prnbqkPRNBQK1-8/]+ [wb] [-KQkq]+ (-|[a-h][36]) [0-9]{1,4} [0-9]{1,5}$/.test(input.fen)) {
    throw Error('Invalid chess position')
  }
  const game = new Chess(input.fen)
  let position = 'position fen ' + game.fen()
  if (input.history != null) {
    if (!Array.isArray(input.history) || input.history.length > 2000) throw Error('Invalid game history')
    const exact = new Chess()
    for (const m of input.history) {
      if (typeof m !== 'string' || !uciMove.test(m)) throw Error('Invalid move')
      exact.move(m)
    }
    if (exact.fen() !== game.fen()) throw Error('Move history does not match the board')
    if (input.history.length) position = 'position startpos moves ' + input.history.join(' ')
  }
  const moves = game.moves({verbose:true})
  if (game.isGameOver()) {
    const mate = game.isCheckmate()
    return {terminal:{best:null,lines:[{rank:1,cp:mate?-30000:0,mate:mate?0:null,pv:[],depth:0}]}}
  }
  const depth = clip(input.depth,12,1,48)
  const count = Math.min(moves.length,clip(input.count,1,1,5))
  const skill = clip(input.skill,20,0,20)
  const elo = input.elo == null ? 0 : clip(input.elo,1600,1320,3190)
  const nodes = clip(input.nodes,60000,250,5000000)
  const time = clip(input.time,600,80,5000)
  const priority = clip(input.priority,1,0,5)
  const commands = [
    'setoption name UCI_LimitStrength value '+(elo?'true':'false'),
    'setoption name Skill Level value '+skill,
    'setoption name MultiPV value '+count,
    ...(elo ? ['setoption name UCI_Elo value '+elo] : []),
    position,
    'go depth '+depth+' nodes '+nodes+' movetime '+time
  ]
  return {commands,priority,time,legal:new Set(moves.map(m=>m.lan)),
    cacheable:!elo && skill === 20 && priority < 5}
}

// One process is shared by the four opponents, lessons and replay. No ponder,
// background matches or continuous analysis. A real move takes queue priority.
export class NativeEngine {
  constructor(executable) {
    this.path = executable
    this.queue = []
    this.cache = new Map()
    this.ready = false
    this.closed = false
    this.current = null
  }
  async search(input) {
    const spec = validatedSearch(input)
    if (this.closed) throw Error('Engine is closed')
    if (spec.terminal) return spec.terminal
    const key = spec.commands.join('\n')
    if (spec.cacheable && this.cache.has(key)) {
      const prior = this.cache.get(key)
      prior.priority = Math.max(prior.priority,spec.priority)
      return prior.promise
    }
    if (this.queue.length >= 32) throw Error('Engine queue is full')
    const task = {...spec,key}
    task.promise = new Promise((resolve,reject)=>Object.assign(task,{resolve,reject}))
    this.queue.push(task)
    if (spec.cacheable) {
      if (this.cache.size >= 640) this.cache.delete(this.cache.keys().next().value)
      this.cache.set(key,task)
    }
    this.pump()
    return task.promise
  }
  arm(ms,message) {
    clearTimeout(this.timeout)
    this.timeout = setTimeout(()=>this.fail(Error(message)),ms)
  }
  start() {
    const proc = this.child = spawn(this.path,[],{windowsHide:true,stdio:['pipe','pipe','ignore']})
    const lose = err=>{if (this.child===proc) this.fail(err)}
    proc.once('error',lose)
    proc.stdin.on('error',lose)
    proc.once('exit',()=>lose(Error('Stockfish stopped early')))
    const lines = createInterface({input:proc.stdout,crlfDelay:Infinity})
    lines.on('line',line=>{if (this.child === proc) this.receive(line.trim())})
    this.arm(30000,'Stockfish did not start in time')
    this.send(['uci'])
  }
  send(commands) {
    this.child.stdin.write(commands.join('\n')+'\n')
  }
  receive(row) {
    if (row.startsWith('id name ')) {
      if (!/^id name Stockfish 19(\s|$)/.test(row)) return this.fail(Error('Expected Stockfish 19'))
      this.version = row.slice(8)
    } else if (row==='uciok') {
      this.send(['setoption name Threads value 1','setoption name Hash value 64','ucinewgame','isready'])
    } else if (row==='readyok') {
      clearTimeout(this.timeout)
      this.ready = true
      this.pump()
    } else if (row.includes('CRITICAL ERROR')) {
      this.fail(Error('Stockfish could not read this position'))
    } else if (this.current && row.startsWith('info depth ')) {
      const info = parseInfo(row)
      if (info && this.current.legal.has(info.pv[0])) this.current.lines.set(info.rank,info)
    } else if (this.current && row.startsWith('bestmove ')) {
      const job = this.current
      const best = row.split(/\s+/)[1]
      const lines = [...job.lines.values()].sort((a,b)=>a.rank-b.rank)
      if (!job.legal.has(best) || !lines.length) return this.fail(Error('No legal engine answer'))
      clearTimeout(this.timeout)
      this.current = null
      job.resolve({best,lines,engine:this.version})
      this.pump()
    }
  }
  pump() {
    if (this.closed || this.current || !this.queue.length) return
    if (!this.child) return this.start()
    if (!this.ready) return
    this.queue.sort((a,b)=>b.priority-a.priority)
    const job = this.current = this.queue.shift()
    job.lines = new Map()
    this.arm(job.time + 13000,'Stockfish did not finish its search')
    this.send(job.commands)
  }
  fail(err) {
    clearTimeout(this.timeout)
    this.ready = false
    const proc = this.child
    this.child = null
    proc?.kill()
    for (const job of [this.current,...this.queue]) {
      if (!job) continue
      this.cache.delete(job.key)
      job.reject(err)
    }
    this.current = null
    this.queue = []
  }
  close() {
    this.closed = true
    this.fail(Error('Closing game'))
  }
}
