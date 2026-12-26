import { useState } from 'react';
import { PremiumCardFan } from '../components/PremiumCard';
import { createDeck, dealToPlayers, shuffleDeck } from '../game/deck';
import { compareHands, evaluateHand, getHandRankName } from '../game/handRanking';

function deal() {
  const { hands } = dealToPlayers(shuffleDeck(createDeck()), 2);
  return hands.map(cards => evaluateHand(cards));
}

// A short heads-up drill. No account, room, chip balance or rewards are involved.
export function PracticeHand({ onExit }: { onExit: () => void }) {
  const [[you, opponent], setHands] = useState(deal);
  const [seen, setSeen] = useState(false);
  const [contribution, setContribution] = useState(0);
  const [result, setResult] = useState('');
  const [record, setRecord] = useState({ played: 0, won: 0 });
  const done = !!result;
  const cost = seen ? 20 : 10;

  function finish(pack: boolean) {
    const score = pack ? -1 : compareHands(you, opponent);
    setResult(pack ? 'You packed' : score === 0 ? 'Tie' : score > 0 ? 'You won' : 'Maya won');
    setRecord(({ played, won }) => ({ played: played + 1, won: won + Number(score > 0) }));
  }

  function play() {
    if (!contribution) setContribution(cost + 10);
    else if (!seen) setSeen(true);
    else finish(false);
  }

  return (
    <div className="practice-hand text-center">
      <div className="flex items-center justify-between text-sm">
        <button autoFocus onClick={onExit} className="min-h-11 text-[#ffda8f]">← Exit practice</button>
        <span>{record.won} {record.won === 1 ? "win" : "wins"} · {record.played} played</span>
      </div>
      <h1 className="font-display text-2xl">Practice with Maya</h1>
      <p className="text-xs text-[#bdd6ca]">Local training · Simulated chips only</p>
      <div className="my-4 flex flex-col items-center gap-1" key={you.cards.map(c => c.rank + c.suit).join()}>
        <PremiumCardFan size="lg" cards={done ? opponent.cards : [undefined, undefined, undefined]} hidden={!done} />
        <p className="text-sm">Maya · {done ? getHandRankName(opponent.rank) : 'Playing blind'}</p>
        <strong className="my-2 text-xl text-[#ffda8f]" aria-live="polite">{result || `Pot · ${20 + contribution}`}</strong>
        <PremiumCardFan size="xl" cards={seen || done ? you.cards : [undefined, undefined, undefined]} hidden={!seen && !done} />
        <p className="text-sm">You · {seen || done ? getHandRankName(you.rank) : 'Playing blind'}</p>
      </div>
      <p className="mb-4 text-sm leading-5 text-[#c1d6cc]" role="status">
        {done ? `Final pot · ${20 + contribution + (result === 'You packed' ? 0 : 20)}. Strongest first · Trail, pure sequence, sequence, color, pair, high card. Equal ranks use card values.`
          : contribution ? seen ? 'Show compares both hands for 20 chips. Pack concedes the pot.' : 'Maya called blind. See your cards to unlock Show, or pack to concede.'
          : seen ? 'After looking, your chaal costs twice the blind stake. Maya will call blind.'
          : 'Each player put in 10. Play blind for 10 or see your cards and pay 20 to stay in.'}
      </p>
      {done ? <button className="entry-primary" onClick={() => {
        setHands(deal()); setSeen(false); setContribution(0); setResult('');
      }}>Deal again</button> : <>
        <button className="entry-primary" onClick={play}>
          {contribution ? seen ? 'Show hands · 20' : 'See cards' : seen ? 'Chaal · 20' : 'Play blind · 10'}
        </button>
        <div className="mt-2 flex justify-evenly">
          {!seen && !contribution && <button className="min-h-11 text-[#ffda8f]" onClick={() => setSeen(true)}>See cards</button>}
          <button className="min-h-11" onClick={() => finish(true)}>Pack</button>
        </div>
      </>}
    </div>
  );
}
