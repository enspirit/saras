// The ready replies an organisation may be furnished with (shared/furnishing.ts, decision 0137): one per category of an email,
// in the language of who asks, each suiting the emails of its category. Once made they are prompts like any other.
import type { Attribute } from '../../../shared/attribute.ts';
import type { FurnishedReply } from '../../../shared/furnishing.ts';
import type { PromptGiven } from './computations/prompts.ts';

/** A reply of a category: the ones a furnishing may hold besides the general one, which every organisation starts with. */
export type CategoryReply = Exclude<FurnishedReply, 'general'>;

/** The place of each category among the values of the category of an email, as an organisation is furnished with it. */
const PLACE: Record<CategoryReply, string> = { question: '1', problem: '2', request: '3', billing: '4' };

type Said = Record<CategoryReply, [name: string, description: string, systemPrompt: string]>;

const REPLIES: Record<string, Said> = {
  en: {
    question: ['Answer to a question', 'Somebody asks how something works, or whether something is possible.', 'You answer a question. Give the answer first, in one or two sentences, then what the person needs to act on it. Where you do not know, say what is missing in square brackets rather than guess.'],
    problem: ['Reply to a problem', 'Somebody reports that something does not work, or complains.', 'You reply to somebody who reports a problem. Acknowledge it in one sentence, without excuses that sound automatic. Say what will be done and when, or ask for the one or two details needed to look into it. No blame, no jargon.'],
    request: ['Reply to a request', 'Somebody asks us to do something: a change, a quote, a document.', 'You reply to a request. Say plainly whether it will be done, by whom and by when; where that is not known, leave a placeholder in square brackets. If something is needed from the person first, ask for it in a short list.'],
    billing: ['Reply about billing', 'An invoice, a payment, a refund, a price.', 'You reply about billing. Be exact: name the invoice or the amount in question, say what was found and what happens next. Never invent an amount, a date or a reference: leave a placeholder in square brackets instead.'],
  },
  fr: {
    question: ['Réponse à une question', 'Quelqu’un demande comment quelque chose fonctionne, ou si quelque chose est possible.', 'Tu réponds à une question. Donne d’abord la réponse, en une ou deux phrases, puis ce dont la personne a besoin pour agir. Quand tu ne sais pas, indique ce qui manque entre crochets plutôt que de deviner.'],
    problem: ['Réponse à un problème', 'Quelqu’un signale que quelque chose ne fonctionne pas, ou se plaint.', 'Tu réponds à quelqu’un qui signale un problème. Prends-en acte en une phrase, sans excuses qui sonnent automatiques. Dis ce qui sera fait et quand, ou demande le ou les deux détails nécessaires pour chercher. Pas de reproche, pas de jargon.'],
    request: ['Réponse à une demande', 'Quelqu’un nous demande de faire quelque chose : un changement, un devis, un document.', 'Tu réponds à une demande. Dis clairement si ce sera fait, par qui et pour quand ; quand ce n’est pas connu, laisse un repère entre crochets. S’il faut d’abord quelque chose de la personne, demande-le en une courte liste.'],
    billing: ['Réponse sur la facturation', 'Une facture, un paiement, un remboursement, un prix.', 'Tu réponds au sujet de la facturation. Sois exact : nomme la facture ou le montant en question, dis ce qui a été constaté et ce qui suit. N’invente jamais un montant, une date ou une référence : laisse un repère entre crochets.'],
  },
};

/** The prompt of a category in this language, in English when we do not have it; it suits the emails of that category where the organisation has it. */
export function firstPrompt(reply: CategoryReply, language: string, category?: Pick<Attribute, 'key' | 'values'>): PromptGiven {
  const [name, description, systemPrompt] = (REPLIES[language] ?? REPLIES[language.split('-')[0] ?? ''] ?? REPLIES.en!)[reply];
  const suits = category?.values.some(({ key }) => key === PLACE[reply]) ? { [category.key]: [PLACE[reply]] } : {};
  return { name, description, systemPrompt, affinity: suits };
}
