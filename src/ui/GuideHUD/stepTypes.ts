export type PBStep =
  | { id: string; type: 'say'; text: string }
  | {
      id: string;
      type: 'ask';
      text: string;
      options: Array<{
        id: string;
        label: string;
        correct?: boolean;
        onCorrect?: string;
        onWrong?: string;
      }>;
    }
  | { id: string; type: 'hint'; text: string }
  | { id: string; type: 'waitForEvent'; event: 'beam_hit' | 'beam_miss' }
  | { id: string; type: 'goto'; next: string };

export interface GuideScript {
  steps: PBStep[];
  startId: string;
}

