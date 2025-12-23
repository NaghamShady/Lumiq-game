export type GuideEvent = 
  | "story:end"
  | "level:start"
  | "element:placed"
  | "predict:clicked"
  | "beam:hit"
  | "beam:miss"
  | "timer:low"
  | "level:win"
  | "level:retry";

export interface GuideLine {
  id: string;
  text: string;
  avatar?: string;
  sfx?: string;
  autoNextMs?: number;
}

export interface GuideScript {
  id: string;
  world: "mirror" | "refraction" | "prism";
  level: number;
  sequences: Partial<Record<GuideEvent, GuideLine[]>>;
}

