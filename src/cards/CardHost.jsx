import React, { useEffect, useMemo, useState } from 'react';
import { FileQuestion } from 'lucide-react';
import { useTheme, cx, Modal, Button, CardNavContext } from '@/ds';
import { useStore } from '@/store/store.js';
import { useCard, openCard, closeCard, backCard, cardBeneath } from '@/lib/router.js';
import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { CARD_KINDS, loadCard, cardTitle } from './registry.js';

/**
 * The card host — mounted once, in the app shell.
 *
 * It reads `?card=kind:id` and mounts that record's card over whatever page is
 * showing. Every record in the product opens here: from a row, a chip, a link
 * inside another card, or a search result. One card on screen at a time; a
 * card opened from a card replaces it and the frame offers one step back.
 */
export function CardHost() {
  const card = useCard();
  if (!card) return null;
  return (
    <ErrorBoundary key={card.key}
      fallback={(error) => <CardProblem title="This card could not be shown" detail={String(error?.message || error)} />}>
      <OpenCard card={card} />
    </ErrorBoundary>
  );
}

function OpenCard({ card }) {
  const [loaded, setLoaded] = useState({ key: null, Card: null, state: 'loading' });
  const beneath = cardBeneath();
  const beneathTitle = useStore(s => (beneath ? cardTitle(s, beneath.kind, beneath.id) : null));

  useEffect(() => {
    let live = true;
    setLoaded({ key: card.key, Card: null, state: 'loading' });
    loadCard(card.kind).then(
      (Card) => { if (live) setLoaded({ key: card.key, Card, state: Card ? 'ready' : 'missing' }); },
      () => { if (live) setLoaded({ key: card.key, Card: null, state: 'missing' }); },
    );
    return () => { live = false; };
  }, [card.key, card.kind]);

  const nav = useMemo(() => ({
    back: beneath ? { label: beneathTitle || beneath.id, go: backCard } : null,
    open: openCard,
    close: closeCard,
  }), [beneath?.key, beneathTitle]);

  /* Nothing to show while the card's code loads — but say so in the DOM, so a test can tell
   * "no card yet" from "no card" (see `data-relayhq-loading` in App.jsx). */
  if (loaded.key !== card.key || loaded.state === 'loading') return <span data-relayhq-loading="card" hidden />;
  if (loaded.state !== 'ready') {
    const noun = CARD_KINDS[card.kind]?.noun || card.kind;
    return (
      <CardNavContext.Provider value={nav}>
        <CardProblem title={`This ${noun} cannot be opened here yet`}
          detail={CARD_KINDS[card.kind] ? `Its card is not built: ${CARD_KINDS[card.kind].name}.` : `There is no kind of record called “${card.kind}”.`} />
      </CardNavContext.Provider>
    );
  }
  const Card = loaded.Card;
  return (
    <CardNavContext.Provider value={nav}>
      <Card id={card.id} onClose={closeCard} />
    </CardNavContext.Provider>
  );
}

/** What a card renders when its record is not in the store. Exported for cards to use. */
export function CardMissing({ kind, id }) {
  const noun = CARD_KINDS[kind]?.noun || 'record';
  return <CardProblem title={`No such ${noun}`} detail={`Nothing here is called ${id}. It may have been deleted, or the link is wrong.`} />;
}

function CardProblem({ title, detail }) {
  const { t } = useTheme();
  return (
    <Modal record open onClose={closeCard} accent="gray" size="modalMd" icon={FileQuestion} title={title}
      footer={<><span /><Button variant="soft" onClick={closeCard}>Close</Button></>}>
      <p className={cx('text-sm', t.textSecondary)}>{detail}</p>
    </Modal>
  );
}
