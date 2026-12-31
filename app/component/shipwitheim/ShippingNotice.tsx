'use client';

import { Anchor, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import styles from './ShippingNotice.module.css';

export default function ShippingNotice() {
  const [paused, setPaused] = useState(false);

  return (
    <section className={styles.scene} data-paused={paused} aria-label="Ship with MarineMart">
      <div className={styles.sky} aria-hidden="true">
        <div className={styles.sun} />
        <div className={styles.coast} />
        <div className={styles.lighthouse} />
      </div>
      <h1 className={styles.title}>
        <span aria-hidden="true"><Anchor size={27} /></span>
        Ship with MarineMart
      </h1>
      <div className={styles.sea} aria-hidden="true">
        <div className={styles.sunlight} />
        <div className={styles.ripples} />
      </div>

      <div className={styles.voyage}>
        <div className={styles.wake} aria-hidden="true" />
        <div className={styles.reveal}>
          <div className={styles.waterline}>
            <h2 className={styles.message}>Coming Soon</h2>
          </div>
        </div>
        <div className={styles.ship} aria-hidden="true" />
        <div className={styles.spray} aria-hidden="true" />
      </div>

      <button
        type="button"
        className={styles.control}
        onClick={() => setPaused(!paused)}
        aria-label={paused ? 'Play ship animation' : 'Pause ship animation'}
      >
        {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
      </button>
    </section>
  );
}
