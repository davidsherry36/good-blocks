"use client";

import { BlockShape3D } from "./BlockShape3D";

export function ManifestoView({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen manifesto">
      <div className="page-hdr">
        <button className="manifesto-back" type="button" onClick={onBack}>
          Menu
        </button>
      </div>
      <article className="manifesto-page">
        <div className="manifesto-mark">
          <BlockShape3D shape="lift" color="#9FDCD5" size={56} />
          <BlockShape3D shape="read" color="#FC9F7E" size={56} />
          <BlockShape3D shape="walk" color="#7FD3B9" size={56} />
          <BlockShape3D shape="unwind" color="#C1B1D8" size={56} />
        </div>
        <h1>Good Blocks</h1>
        <p className="manifesto-sub">Time blocking for life.</p>
        <p>
          Everyone time blocks for business. This is time blocking for life—using the next hour well.
        </p>
        <p>
          A lot of life can happen in 30 minutes to an hour. Even as a new dad, 30 minutes is enough for real life: a
          full walk, a catch-up call with a friend, 20–30 minutes of intentional guitar practice, studying something you
          care about, or reading a good book.
        </p>
        <p>
          Each block is a small physical piece you choose and place on your day—stacking good blocks together into a day
          and a week you are proud of. Options, never quotas. No streaks. No guilt.
        </p>
      </article>
    </div>
  );
}
