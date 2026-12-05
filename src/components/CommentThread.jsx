import React, { useState } from 'react';
import { useTheme, cx, Button, Textarea } from '@/ds';
import { useStore, addTo, patchIn, getState, nowISO, uid } from '@/store/store.js';
import { PersonLink } from '@/components/PersonLink.jsx';
import { isAdministrator, signedInPerson } from '@/lib/roles.js';

/**
 * CommentThread — what people said about a record. Round three, W17.9.
 *
 * Phil, 2026-12-04: "Comments should be uneditable, except to be deleted by an
 * approved permission level" — "Administrator role is fine for deleting
 * comments, we can expand this later."
 *
 * So: the comments on `{ kind, id }` oldest first, each signed and dated; a box
 * and a Post comment button; NO edit control anywhere. An Administrator sees
 * Remove on each, which asks first (inline — the page cannot use confirm()) and
 * then empties the body in the store and records who removed it and when. The
 * entry stays and reads "Removed by <name>, <when>".
 *
 * Every write goes to the store first and the thread renders from the store, so
 * nothing on screen claims a comment the store does not hold. A ticket has no
 * thread: its replies and internal notes are its notes.
 *
 * Content only — the card wraps it in its own block, placed last in its scroll.
 */

/* Selectors take nothing from props (see PersonLink): select the collections, filter in render. */
const selectComments = s => s.comments;
const selectMe = s => signedInPerson(s);

function fmtWhen(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export function CommentThread({ kind, id, accent = 'purple' }) {
  const { t } = useTheme();
  const all = useStore(selectComments);
  const me = useStore(selectMe);
  const comments = (all || []).filter(c => c.on && c.on.kind === kind && c.on.id === id)
    .slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const admin = isAdministrator(me);

  return (
    <div className="space-y-3" data-relayhq-thread={`${kind}:${id}`}>
      {comments.length === 0
        ? <p className={cx('text-xs', t.textMuted)}>No comments yet.</p>
        : (
          <ol className="space-y-2.5">
            {comments.map(c => <CommentEntry key={c.id} comment={c} canRemove={admin} me={me} accent={accent} />)}
          </ol>
        )}
      <Composer kind={kind} id={id} me={me} accent={accent} />
    </div>
  );
}

function CommentEntry({ comment, canRemove, me }) {
  const { t, a } = useTheme();
  const danger = a('red');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(null);
  const removed = !!comment.removedAt;

  function remove() {
    const stamp = { body: '', removedBy: me?.id || null, removedAt: nowISO() };
    patchIn('comments', comment.id, stamp);
    const stored = (getState().comments || []).find(c => c.id === comment.id);
    if (!stored || stored.body !== '' || !stored.removedAt) {
      setError('The comment was not removed. Try again.');
      return;
    }
    setError(null);
    setAsking(false);
  }

  return (
    <li data-relayhq-comment={comment.id} className={cx('rounded-xl border px-3 py-2', t.borderLight)}>
      <div className="flex items-center gap-2 min-w-0">
        <span className={cx('text-xs min-w-0 truncate', t.textSecondary)}>
          <PersonLink id={comment.authorId} className="font-medium" />{' · '}{fmtWhen(comment.at)}
        </span>
        {canRemove && !removed && !asking && (
          <Button variant="ghost" size="xs" className="ml-auto" onClick={() => setAsking(true)}
            aria-label="Remove this comment">
            Remove
          </Button>
        )}
      </div>
      {removed ? (
        <p className={cx('text-xs italic mt-1', t.textMuted)}>
          Removed by <PersonLink id={comment.removedBy} />, {fmtWhen(comment.removedAt)}
        </p>
      ) : (
        <p className={cx('text-sm mt-1 whitespace-pre-wrap break-words', t.text)}>{comment.body}</p>
      )}
      {asking && !removed && (
        <div role="group" aria-label="Confirm removing this comment"
          className={cx('mt-2 rounded-lg border px-3 py-2 flex items-center gap-2 flex-wrap', danger.border, danger.soft)}>
          <span className={cx('text-xs mr-auto', t.text)}>
            Remove this comment? Its text is deleted for everyone; the entry stays and says who removed it.
          </span>
          <Button variant="ghost" size="xs" onClick={() => { setAsking(false); setError(null); }}>Keep it</Button>
          <Button variant="soft" accent="red" size="xs" onClick={remove}>Remove comment</Button>
        </div>
      )}
      {error && <p role="alert" className={cx('text-xs mt-1', danger.fg)}>{error}</p>}
    </li>
  );
}

function Composer({ kind, id, me, accent }) {
  const { t, a } = useTheme();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState(null);
  const ready = draft.trim().length > 0 && !!me;

  function post() {
    if (!ready) return;
    const record = { id: uid('cmt'), on: { kind, id }, authorId: me.id, at: nowISO(), body: draft.trim(), removedBy: null, removedAt: null };
    addTo('comments', record);
    // The box clears only once the store holds the comment — the thread above renders from it.
    if (!(getState().comments || []).some(c => c.id === record.id)) {
      setError('The comment was not posted. Your text is still here.');
      return;
    }
    setError(null);
    setDraft('');
  }

  return (
    <div>
      <Textarea rows={2} accent={accent} value={draft} aria-label="Write a comment"
        placeholder="Add a comment. Once posted it cannot be edited."
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); post(); } }} />
      <div className="flex items-center justify-end gap-2 mt-1.5">
        {error && <span role="alert" className={cx('text-xs mr-auto', a('red').fg)}>{error}</span>}
        <Button variant="soft" accent={accent} size="sm" disabled={!ready} onClick={post}>Post comment</Button>
      </div>
    </div>
  );
}
