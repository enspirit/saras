# Us and them

Who wrote an email, seen from the mailbox of its thread: what saras means by *we*, *they*, *ours* and *theirs*, the ways of telling them apart, and the examples that hold each way. The code says it once, in [`sides.ts`](../software/saras/src/domain/emails/computations/sides.ts), and everything else derives from it; [decision 0080](decisions/0080-an-email-has-a-side-and-a-way-tells-ours-from-theirs.md) says why.

## The definitions

An email has one of three **sides**, seen from the mailbox of its thread:

| Side | It is |
| --- | --- |
| Us | An email the mailbox of its thread sent: saras handed it over, or a fetch read it in the mailbox's folder of sent mail. And the copy that mailbox received of it: an email that carries the Message-ID of one it sent. |
| Internal | An email that is not us, written by somebody of the organisation. Who that is, a way says. |
| Them | Every other email. |

The interface says *we* and *they* only: internal is a variable of the model, shown nowhere.

What derives from the sides:

- **An email is ours** when its side is us, or when it is internal and the way counts it as ours. Otherwise it is **theirs**.
- **A thread is begun by us** when it holds an email its mailbox sent that answers none ([decision 0072](decisions/0072-a-member-writes-an-email-that-answers-none.md)). That email is its first, whatever the dates say.
- **The other party** of a thread is who wrote its first email; in a thread we began, whom that email went to.
- **We wrote last** in a thread when its newest email is ours; a thread is dated from the newest of its emails that is theirs, and from its newest when all are ours ([decision 0048](decisions/0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md)).

Us is a fact, the same in every way. So are *begun by us*, the other party, the email a reply answers and the emails a list holds: they read us alone. **A way changes only who wrote last**: what a card says, the date a list is ordered by, and the filter on the last word.

## The ways

A way of telling is two answers: who is internal, and what an internal email counts as. An organisation is told by one way.

| Way | Who is internal | An internal email counts as | State |
| --- | --- | --- | --- |
| Mailbox | Nobody needs to be known | Theirs | Built, and the one in use |
| Organisation | The addresses of the mailboxes connected in the organisation | Ours | Built: it is what saras said until decision 0080 |
| Connected, writing out | The addresses of the mailboxes connected in the organisation | Ours when written to somebody else, theirs when written to the mailbox | Not built |
| Domain | The addresses of the organisation's domain names | Ours | Not built: saras does not hold the domain names of an organisation |
| Domain, writing out | The addresses of the organisation's domain names | Ours when written to somebody else, theirs when written to the mailbox | Not built: the same |

*Written to somebody else* means the mailbox's address is not among the To of the email: a copy does not make the mailbox its addressee.

The mailbox way needs nothing saras does not hold, and errs toward attention, never toward silence. Its weak case is a colleague who answers a customer from their own address: the thread comes up once, with *They wrote last*. *Domain, writing out* handles that case and a request among us both, and is the likely second.

## The examples

The tables below are the specification of the sides: [`the-sides-by-example.test.ts`](../software/saras/test/integration/the-sides-by-example.test.ts) reads them from this file and runs every row against each way that is built. A way is right when every row of its column holds; a new way is a new column.

Every example stands in the same setting:

- The organisation Acme, whose domain name is acme.example.
- Its shared mailbox support@acme.example: every thread below is one of that mailbox.
- Alice, a colleague whose own mailbox alice@acme.example is connected in Acme.
- Bob, a colleague at bob@acme.example who connected no mailbox.
- Claire, a customer at claire@client.example.

### The side of an email

*Kept* says how the mailbox holds the email: `received`, `sent`, or `received, as sent` for the copy it received of the email before it. A cell says the side, and after a comma what an internal email counts as.

<!-- examples: emails -->
| Example | From | To | Copy | Kept | Mailbox | Organisation | Connected, writing out | Domain | Domain, writing out |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A customer writes | Claire | support | | received | them | them | them | them | them |
| We write to the customer | support | Claire | | sent | us | us | us | us | us |
| The copy to ourselves | support | Claire | support | received, as sent | us | us | us | us | us |
| The scanner sends a scan | support | support | | received | them | internal, ours | internal, theirs | internal, ours | internal, theirs |
| Alice asks support | Alice | support | | received | them | internal, ours | internal, theirs | internal, ours | internal, theirs |
| Bob asks support | Bob | support | | received | them | them | them | internal, ours | internal, theirs |
| Alice answers the customer | Alice | Claire | support | received | them | internal, ours | internal, ours | internal, ours | internal, ours |
| Bob answers the customer | Bob | Claire | support | received | them | them | them | internal, ours | internal, ours |

The mailbox way knows nobody as internal: what is internal by another way is *them* by it.

### What a thread says

A thread holds the emails named, in that order: the first answers none, each of the others answers the one before. *Card names* is the other party, and no way changes it. Under a way, *They* reads: the card says *They wrote last* and the thread is dated from its newest email. *We* reads: the card says *We wrote last* and the thread stays where it was.

Where every way agrees, the thread holds no internal email:

<!-- examples: threads -->
| The thread holds | Card names | Mailbox | Organisation | Connected, writing out | Domain | Domain, writing out |
| --- | --- | --- | --- | --- | --- | --- |
| A customer writes | Claire | They | They | They | They | They |
| A customer writes; We write to the customer | Claire | We | We | We | We | We |
| A customer writes; We write to the customer; A customer writes | Claire | They | They | They | They | They |
| We write to the customer | To Claire | We | We | We | We | We |
| We write to the customer; The copy to ourselves | To Claire | We | We | We | We | We |

Where the ways differ, the thread ends with an internal email:

<!-- examples: threads -->
| The thread holds | Card names | Mailbox | Organisation | Connected, writing out | Domain | Domain, writing out |
| --- | --- | --- | --- | --- | --- | --- |
| Alice asks support | Alice | They | We | They | We | They |
| Bob asks support | Bob | They | They | They | We | They |
| The scanner sends a scan | support | They | We | They | We | They |
| A customer writes; Alice answers the customer | Claire | They | We | We | We | We |
| A customer writes; Bob answers the customer | Claire | They | They | They | We | We |

The ways split on two questions. Does a request among us call for the mailbox's team? Yes by the mailbox way and by both that tell writing out. Does a colleague's answer to a customer leave the thread quiet? Yes by every way but the mailbox way; for Bob, only when a domain name says who is internal.

## Who reads what

| What a member sees, or what saras does | Reads |
| --- | --- |
| A card: *They wrote last* or *We wrote last*, the mark and the date of its last email, *AI proposed* shown only when they wrote last | Ours, of the newest email |
| The order of a list, of a board and of a column of a kanban | The newest email that is theirs |
| A board's filter on the last word | Ours, of the newest email |
| The name on a card, the subject and the date a thread began | Begun by us, and the other party |
| What a box, a search and a board's filters match and count | The emails that are not us, and the first of a thread we began that nobody answered |
| A thread: the mark of each email, which emails offer *Reply*, the email the reply area answers | Us |
| The recipients of a reply: to whom our email went, when the email answered is us | Us |
| The proposals the AI prepares unasked: for the newest email of a thread in our camp | Not us |
| A sender rule: of a thread somebody else began, by who wrote first | Begun by us, and the other party |

Three things look alike and are not sides. The AI writes on behalf of the address of the mailbox, which a reply never has among its recipients. The steps *In our camp* and *In their camp* say whose turn it is, and only a member says so ([decision 0050](decisions/0050-the-steps-of-a-thread-say-whose-turn-it-is.md)). And a draft, a proposal and a reply that is leaving are drawn as ours because of what they are, not of an email.

## Adding a way

A way is an object of `sides.ts`: a name and its two answers, each a condition on an email of a statement. Add its column to the tables above if it is not there, list it as built, and the examples run against it. What chooses the way of an organisation is one constant of that module today; the day organisations choose, it is decided there, in the statement, from what the organisation keeps: every statement that reads a side has the organisation as its first parameter.
