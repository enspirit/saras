// The migrations, in the order they are applied: one file each under migrations/, named after
// its id. A new one is added at the end; one that was released is never edited again, since
// the databases that have it will not run it twice.
//
// Several versions of the server may run on one database while an upgrade is under way: a
// migration leaves the version before it working. What it stops using is removed by a later
// one, once no server of that version is left.
import { baseline } from './migrations/0001-baseline.ts';
import { scheduledTasks } from './migrations/0002-scheduled-tasks.ts';
import { noSortingByTheAi } from './migrations/0003-no-sorting-by-the-ai.ts';
import { nothingKeptOfTheAiSorting } from './migrations/0004-nothing-kept-of-the-ai-sorting.ts';
import { theHtmlOfAnEmail } from './migrations/0005-the-html-of-an-email.ts';
import { priorityIsAnAttributeLikeAnyOther } from './migrations/0006-priority-is-an-attribute-like-any-other.ts';
import { aMemberArrangesTheirBoards } from './migrations/0007-a-member-arranges-their-boards.ts';
import { aMailboxIsConnectedOnce } from './migrations/0008-a-mailbox-is-connected-once.ts';
import { aMembershipApartFromThePerson } from './migrations/0009-a-membership-apart-from-the-person.ts';
import { aPersonMayHaveSeveralMemberships } from './migrations/0010-a-person-may-have-several-memberships.ts';
import { aPersonSaysNoOrganisation } from './migrations/0011-a-person-says-no-organisation.ts';
import { whereAPersonLastActed } from './migrations/0012-where-a-person-last-acted.ts';
import { anOperatorOfTheInstallation } from './migrations/0013-an-operator-of-the-installation.ts';
import { aSessionKeepsAHashOfItsToken } from './migrations/0014-a-session-keeps-a-hash-of-its-token.ts';
import { repliesAndProposalsAreFoundByTheirEmail } from './migrations/0015-replies-and-proposals-are-found-by-their-email.ts';
import { aPreConfiguredAttributeIsKeptOnce } from './migrations/0016-a-pre-configured-attribute-is-kept-once.ts';
import { emailsBelongToAThread } from './migrations/0017-emails-belong-to-a-thread.ts';
import { aThreadHoldsTheValuesOfItsAttributes } from './migrations/0018-a-thread-holds-the-values-of-its-attributes.ts';
import { anEmailKeepsNothingOfTheOldSorting } from './migrations/0019-an-email-keeps-nothing-of-the-old-sorting.ts';
import { aProposalIsKeptAsAProposal } from './migrations/0020-a-proposal-is-kept-as-a-proposal.ts';
import { aDraftWaitsInSaras } from './migrations/0021-a-draft-waits-in-saras.ts';
import { aBoardSaysHowItIsShown } from './migrations/0022-a-board-says-how-it-is-shown.ts';
import { aProposalCanBeSetAside } from './migrations/0023-a-proposal-can-be-set-aside.ts';
import { aReplyHasBlindCopies } from './migrations/0024-a-reply-has-blind-copies.ts';
import { aReplyLeavesAfterAMoment } from './migrations/0025-a-reply-leaves-after-a-moment.ts';
import { aFolderHasAMark } from './migrations/0026-a-folder-has-a-mark.ts';
import { anEmailIsFoundByItsMessageId } from './migrations/0027-an-email-is-found-by-its-message-id.ts';
import { anOrganisationChoosesItsWorkflow } from './migrations/0028-an-organisation-chooses-its-workflow.ts';
import { aMemberWritesAnEmailThatAnswersNone } from './migrations/0029-a-member-writes-an-email-that-answers-none.ts';
import { aFileWaitsToBeSent } from './migrations/0030-a-file-waits-to-be-sent.ts';
import { aSenderHasALine } from './migrations/0031-a-sender-has-a-line.ts';
import { aMemberLastLooked } from './migrations/0032-a-member-last-looked.ts';
import { aMemberLooksAtEachBoard } from './migrations/0033-a-member-looks-at-each-board.ts';
import { emailsAreFoundByTheirDate } from './migrations/0034-emails-are-found-by-their-date.ts';
import { aPromptHasAText } from './migrations/0035-a-prompt-has-a-text.ts';
import { theSendersAreSortingLines } from './migrations/0036-the-senders-are-sorting-lines.ts';
import { aSortingLineMaySpeakOfTheSubject } from './migrations/0037-a-sorting-line-may-speak-of-the-subject.ts';
import { aSortingLineMaySpeakOfNewsletters } from './migrations/0038-a-sorting-line-may-speak-of-newsletters.ts';
import { aMemberIsSeen } from './migrations/0039-a-member-is-seen.ts';
import { aSortingLineMayAnswerAReply } from './migrations/0040-a-sorting-line-may-answer-a-reply.ts';
import { aRuleMayAskTheMailbox } from './migrations/0041-a-rule-may-ask-the-mailbox.ts';
import { aLineMayAnswerAnyEmail } from './migrations/0042-a-line-may-answer-any-email.ts';
import { aCaseMayWaitHours } from './migrations/0043-a-case-may-wait-hours.ts';
import { aMemberNamesAThread } from './migrations/0044-a-member-names-a-thread.ts';
import { aMemberHasOneLastVisit } from './migrations/0045-a-member-has-one-last-visit.ts';
import { aMemberReadsAnEmail } from './migrations/0046-a-member-reads-an-email.ts';
import { aBoardFiltersAsTheMenuDoes } from './migrations/0047-a-board-filters-as-the-menu-does.ts';
import { aThreadSaysWhenSomethingLastCameIn } from './migrations/0048-a-thread-says-when-something-last-came-in.ts';
import { aBoardMaySplitIntoSubBoards } from './migrations/0049-a-board-may-split-into-sub-boards.ts';
import { aRuleAnswersThreeMomentsOfAConversation } from './migrations/0050-a-rule-answers-three-moments-of-a-conversation.ts';
import { theStepsAreNamedByWhatTheyAre } from './migrations/0051-the-steps-are-named-by-what-they-are.ts';
import { aSortingLineMaySpeakOfWhatAMachineSent } from './migrations/0052-a-sorting-line-may-speak-of-what-a-machine-sent.ts';
import { aSortingLineMaySpeakOfWhatAPersonWrote } from './migrations/0053-a-sorting-line-may-speak-of-what-a-person-wrote.ts';
import { aThreadMayStartAgain } from './migrations/0054-a-thread-may-start-again.ts';
import { anOrganisationSaysWhenItWasFurnished } from './migrations/0055-an-organisation-says-when-it-was-furnished.ts';
import { aSortingLineMayForward } from './migrations/0056-a-sorting-line-may-forward.ts';
import { aThreadSaysWhichLineSortedIt } from './migrations/0057-a-thread-says-which-line-sorted-it.ts';
import { threadsMayBeMerged } from './migrations/0058-threads-may-be-merged.ts';
import { aCardRemembersWhatWasToldOfItAlone } from './migrations/0059-a-card-remembers-what-was-told-of-it-alone.ts';
import { aSortingLineMaySpeakOfWhoAnEmailWasSentTo } from './migrations/0060-a-sorting-line-may-speak-of-who-an-email-was-sent-to.ts';
import { aKeyOpensOneBoard } from './migrations/0061-a-key-opens-one-board.ts';

export interface Migration {
  /** Its number and its name, as its file: 0002-what-it-does. */
  id: string;
  /** SQL statements, separated by semicolons, run one by one. A body quoted `$$ … $$` keeps its own semicolons. */
  sql: string;
  /**
   * For what cannot run in a transaction (CREATE INDEX CONCURRENTLY): its statements run one by
   * one, each committed, under a hold of its own across the servers, and it is written down last.
   * It must be safe to run again after a failure.
   */
  outsideTransaction?: boolean;
}

export const MIGRATIONS: Migration[] = [
  baseline,
  scheduledTasks,
  noSortingByTheAi,
  nothingKeptOfTheAiSorting,
  theHtmlOfAnEmail,
  priorityIsAnAttributeLikeAnyOther,
  aMemberArrangesTheirBoards,
  aMailboxIsConnectedOnce,
  aMembershipApartFromThePerson,
  aPersonMayHaveSeveralMemberships,
  aPersonSaysNoOrganisation,
  whereAPersonLastActed,
  anOperatorOfTheInstallation,
  aSessionKeepsAHashOfItsToken,
  repliesAndProposalsAreFoundByTheirEmail,
  aPreConfiguredAttributeIsKeptOnce,
  emailsBelongToAThread,
  aThreadHoldsTheValuesOfItsAttributes,
  anEmailKeepsNothingOfTheOldSorting,
  aProposalIsKeptAsAProposal,
  aDraftWaitsInSaras,
  aBoardSaysHowItIsShown,
  aProposalCanBeSetAside,
  aReplyHasBlindCopies,
  aReplyLeavesAfterAMoment,
  aFolderHasAMark,
  anEmailIsFoundByItsMessageId,
  anOrganisationChoosesItsWorkflow,
  aMemberWritesAnEmailThatAnswersNone,
  aFileWaitsToBeSent,
  aSenderHasALine,
  aMemberLastLooked,
  aMemberLooksAtEachBoard,
  emailsAreFoundByTheirDate,
  aPromptHasAText,
  theSendersAreSortingLines,
  aSortingLineMaySpeakOfTheSubject,
  aSortingLineMaySpeakOfNewsletters,
  aMemberIsSeen,
  aSortingLineMayAnswerAReply,
  aRuleMayAskTheMailbox,
  aLineMayAnswerAnyEmail,
  aCaseMayWaitHours,
  aMemberNamesAThread,
  aMemberHasOneLastVisit,
  aMemberReadsAnEmail,
  aBoardFiltersAsTheMenuDoes,
  aThreadSaysWhenSomethingLastCameIn,
  aBoardMaySplitIntoSubBoards,
  aRuleAnswersThreeMomentsOfAConversation,
  theStepsAreNamedByWhatTheyAre,
  aSortingLineMaySpeakOfWhatAMachineSent,
  aSortingLineMaySpeakOfWhatAPersonWrote,
  aThreadMayStartAgain,
  anOrganisationSaysWhenItWasFurnished,
  aSortingLineMayForward,
  aThreadSaysWhichLineSortedIt,
  threadsMayBeMerged,
  aCardRemembersWhatWasToldOfItAlone,
  aSortingLineMaySpeakOfWhoAnEmailWasSentTo,
  aKeyOpensOneBoard,
];
