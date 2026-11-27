export interface MotionEnv { reduced: boolean; coarse: boolean }
export type Destroy = () => void;
export type MotionInit = (env: MotionEnv) => Destroy;
