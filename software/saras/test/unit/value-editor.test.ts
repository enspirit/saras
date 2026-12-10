// The values of an attribute, each with its colour: a press on a value is that value's, never
// the first one's. A browser hands a press on a `<label>`, or on what it holds that is no button,
// to the first button inside: the name of a value is therefore in the button that opens its own
// colours, and the field of the editor is named as a group, by no `<label>`.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';

/** What stands for an element where there is no browser: its tag, its attributes and what it holds, nothing of what a browser does. */
class Element {
  tag: string;
  attributes: Record<string, string> = {};
  children: (Element | string)[] = [];
  className = '';
  constructor(tag: string) { this.tag = tag; }
  setAttribute(name: string, value: string): void { this.attributes[name] = value; }
  append(child: Element | string): void { this.children.push(child); }
  replaceChildren(...children: Element[]): void { this.children = children; }
  addEventListener(): void {}
  /** Every element held, at any depth, with the elements that hold it. */
  within(above: Element[] = []): { element: Element; above: Element[] }[] {
    const held = this.children.filter((child) => child instanceof Element);
    return held.flatMap((element) => [{ element, above: [...above, this] }, ...element.within([...above, this])]);
  }
  text(): string { return this.children.map((child) => (child instanceof Element ? child.text() : child)).join(''); }
}

/** The interface is typed against a browser, which these tests are not: its modules are loaded once the stand-in is in place, by their path. */
const molecule = (name: string): Promise<Record<string, (...given: unknown[]) => unknown>> => import(new URL(`../../web/ui/molecules/${name}.ts`, import.meta.url).href);

let Field: (label: string, control: Element, options?: { group: boolean }) => Element;
let ValueEditor: (options: object) => { element: Element };

before(async () => {
  Object.assign(globalThis, { Element, Node: Element, document: { createElement: (tag: string) => new Element(tag), createTextNode: (text: string) => text } });
  Field = (await molecule('field')).Field as typeof Field;
  ValueEditor = (await molecule('value-editor')).ValueEditor as typeof ValueEditor;
});

const editor = (fixed: boolean): Element => ValueEditor({
  values: ['New', 'In progress', 'Done'].map((label) => ({ label, color: 'grey' })),
  colors: ['grey', 'red'], fixed, placeholder: 'Add a value',
  colorLabel: (label: string) => `Colour of ${label}`, colorName: (color: string) => color, removeLabel: (label: string) => `Remove ${label}`,
}).element;

for (const fixed of [false, true]) {
  test(`the name of each value is in the button that opens its own colours${fixed ? ', when the values are fixed too' : ''}`, () => {
    const buttons = editor(fixed).within().filter(({ element }) => element.attributes['aria-haspopup'] === 'dialog').map(({ element }) => element);
    assert.deepEqual(buttons.map((button) => [button.tag, button.text(), button.attributes['aria-label']]), [
      ['button', 'New', 'Colour of New'], ['button', 'In progress', 'Colour of In progress'], ['button', 'Done', 'Colour of Done'],
    ]);
  });
}

test('a field named as a group holds its control in no label, which would hand a press to the first button', () => {
  const field = Field('Values', editor(false), { group: true });
  const held = field.within().map(({ element }) => element);
  assert.equal(held.some((element) => element.tag === 'label'), false);
  const group = held.find((element) => element.attributes.role === 'group');
  const name = held.find((element) => element.attributes.id === group?.attributes['aria-labelledby']);
  assert.equal(name?.text(), 'Values');
});

test('a field of one control keeps its label, which takes a press to the control', () => {
  const input = new Element('input');
  const field = Field('Name', input);
  assert.deepEqual(field.within().filter(({ element }) => element === input).map(({ above }) => above.at(-1)?.tag), ['label']);
});
