import { PartSchema, type Part } from '@/lib/model3d/spec';
import { parts as cloud } from './models/cloud';
import { parts as scaledUp } from './models/cloudChange';
import { parts as growth } from './models/growth';
import { parts as bestQuarter } from './models/growthChange';
import { parts as ide } from './models/ide';
import { parts as tested } from './models/ideChange';
import { parts as launch } from './models/launch';
import { parts as boosted } from './models/launchChange';
import { byDay, parts as phone } from './models/phone';

export type ExampleId = 'ide' | 'phone' | 'growth' | 'cloud' | 'launch';

/** `title` and `prompt` are translation keys; `change` is a follow-up saved together with the model. */
export type Example = {
  id: ExampleId;
  title: string;
  prompt: string;
  parts: Part[];
  change: { title: string; prompt: string; parts: Part[] };
};

const ready = (parts: unknown[]): Part[] => parts.map(part => PartSchema.parse(part));

const example = (id: ExampleId, parts: unknown[], changed: unknown[]): Example => ({
  id,
  title: `ai_ex_${id}`,
  prompt: `ai_ex_${id}_prompt`,
  parts: ready(parts),
  change: {
    title: `ai_ex_${id}_changed`,
    prompt: `ai_ex_${id}_change`,
    parts: ready(changed),
  },
});

/**
 * Models Claude made earlier, in the format it answers in (lib/model3d/prompt.ts), about
 * development and business. They take turns until the visitor writes something; playing them costs
 * no request.
 */
export const EXAMPLES: Example[] = [
  example('ide', ide, tested),
  example('phone', phone, byDay),
  example('growth', growth, bestQuarter),
  example('cloud', cloud, scaledUp),
  example('launch', launch, boosted),
];
