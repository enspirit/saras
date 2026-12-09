// Pure: what the recipients of a reply say of those the email went to besides who is answered,
// and what Reply and Reply all make of them (decision 0056). A blind copy counts for nothing here.

/** To whom a reply goes, as far as its switch is concerned. */
export interface Named {
  to: string[];
  cc: string[];
}

/** Whether an address is one of these, however it was typed. */
const among = (addresses: string[]): ((address: string) => boolean) => {
  const known = new Set(addresses.map((a) => a.toLowerCase()));
  return (address) => known.has(address.toLowerCase());
};

/** 'all' when everyone the email went to gets the reply, 'one' when none of them does, neither when some do: the switch never says what the recipients do not. */
export function addressedTo(others: string[], { to, cc }: Named): 'one' | 'all' | '' {
  const reached = others.filter(among([...to, ...cc])).length;
  return reached === others.length ? 'all' : reached === 0 ? 'one' : '';
}

/** Reply all puts back in copy those of the others the reply lacks; Reply takes them all out. What was typed by hand stays where it is. */
export function addressedAs(toAll: boolean, others: string[], { to, cc }: Named): Named {
  const named = among([...to, ...cc]);
  const other = among(others);
  if (toAll) return { to, cc: [...cc, ...others.filter((a) => !named(a))] };
  return { to: to.filter((a) => !other(a)), cc: cc.filter((a) => !other(a)) };
}
