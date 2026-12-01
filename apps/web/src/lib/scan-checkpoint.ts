// The scan behind the Evidence page's paid-call counts, kept so that it never has to start again. History is read in pieces of a fixed
// size, counted from the router's first block. A piece whose last block is old enough to stay as it is is saved, and is not read from the
// chain again: the saved pieces are the checkpoint. The newest blocks are read fresh each time. One request reads for a limited time;
// if history is left over it says how far it got, and the next request carries on from there. So there is no length of history at
// which the count stops working, and no count is shown for part of a history.
import { scanSettled } from "../../../../src/summary";
import type { CountedEvent, SummaryRpc } from "../../../../src/summary";

/** The blocks in one saved piece. On QIE mainnet this is most of a day. */
export const PIECE_BLOCKS = 20_000;
/** A piece is saved only once its last block has this many blocks after it. */
export const CONFIRMATIONS = 100;
/** How long one request starts new reads for, in milliseconds. */
export const SCAN_BUDGET_MS = 25_000;
const PIECES_AT_ONCE = 4;

/** One piece as it is saved: for each payment the payer, the payee, the signer and the amount in token units. Plain JSON. */
export type Piece = Array<[payer: string, payee: string, signer: string, amount: string]>;

/** Gives back what is saved under a key; with nothing saved, runs `read`, saves what it returns and gives that. A read that fails saves nothing. */
export type CheckpointStore = (key: readonly string[], read: () => Promise<Piece>) => Promise<Piece>;

/** A store that lasts as long as the program does. */
export function memoryStore(saved: Map<string, Piece> = new Map()): CheckpointStore {
  return async (key, read) => {
    const id = key.join("/");
    const held = saved.get(id);
    if (held) return held;
    const piece = await read();
    saved.set(id, piece);
    return piece;
  };
}

export type Scanned =
  | { complete: true; events: CountedEvent[]; toBlock: number }
  /** `reached` is the last block read so far, `toBlock` the one the count has to get to. */
  | { complete: false; reached: number; toBlock: number };

export type ScanOptions = {
  rpc: SummaryRpc;
  router: string;
  chainId: number;
  fromBlock: number;
  store: CheckpointStore;
  budgetMs?: number;
  now?: () => number;
};

export async function scanFromCheckpoint(o: ScanOptions): Promise<Scanned> {
  const now = o.now ?? Date.now;
  const started = now();
  const latest = Number(BigInt((await o.rpc("eth_blockNumber", [])) as string));
  const read = async (from: number, to: number): Promise<Piece> =>
    (await scanSettled(o.rpc, o.router, from, to)).events.map((e) => [e.payer, e.payee, e.signer, e.amount.toString()]);

  // The whole pieces that end far enough behind the newest block to be saved.
  const whole = Math.max(0, Math.floor((latest - CONFIRMATIONS - o.fromBlock + 1) / PIECE_BLOCKS));
  const pieces: Piece[] = [];
  for (let first = 0; first < whole; first += PIECES_AT_ONCE) {
    // The first group is always read, so every request gets further than the one before it.
    if (first > 0 && now() - started >= (o.budgetMs ?? SCAN_BUDGET_MS)) {
      return { complete: false, reached: o.fromBlock + first * PIECE_BLOCKS - 1, toBlock: latest };
    }
    const group = Array.from({ length: Math.min(PIECES_AT_ONCE, whole - first) }, (_, i) => {
      const from = o.fromBlock + (first + i) * PIECE_BLOCKS;
      // The key names everything the piece depends on, so another router, chain, start or size never reads it.
      const key = [String(o.chainId), o.router.toLowerCase(), String(o.fromBlock), String(PIECE_BLOCKS), String(first + i)];
      return o.store(key, () => read(from, from + PIECE_BLOCKS - 1));
    });
    pieces.push(...(await Promise.all(group)));
  }
  const tail = o.fromBlock + whole * PIECE_BLOCKS;
  if (tail <= latest) pieces.push(await read(tail, latest));
  const events = pieces.flat().map(([payer, payee, signer, amount]) => ({ payer, payee, signer, amount: BigInt(amount) }));
  return { complete: true, events, toBlock: latest };
}
