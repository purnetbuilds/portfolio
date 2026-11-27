export interface MotionEnv {
  reduced: boolean;
  coarse: boolean;
  /** Content was already revealed before JS started (safety timeout fired, or pending classes absent): skip entrance states. */
  revealed: boolean;
  /** Restarted after a bfcache restore: one-shot effects that already played (count-ups) must not replay. */
  restored: boolean;
}
export type Destroy = () => void;
export type MotionInit = (env: MotionEnv) => Destroy;
