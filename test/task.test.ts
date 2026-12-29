import Mdps from '../src';
import { writeFileSync } from 'fs';
import { resolve } from 'path';
describe('Task', () => {
  it('common', () => {
    const mdps = new Mdps();
    mdps.parse(`
- [ ] task1 not complete
- [  ] task2 not complete
- [x] task3 complete
- [ x] task4 complete
- [x ] task5 complete
- [ x ] task6 complete
    `);
    const result = mdps.getResult();
    writeFileSync(resolve(__dirname, './json/task_common.json'), JSON.stringify(result, null, '  '));
    expect(
      result[0].type === 'task' &&
      result[0].childs[0].type === 'item' &&
      result[0].childs[0].complete === false &&
      result[0].childs[1].type === 'item' &&
      result[0].childs[1].complete === false &&
      result[0].childs[2].type === 'item' &&
      result[0].childs[2].complete === true &&
      result[0].childs[3].type === 'item' &&
      result[0].childs[3].complete === true &&
      result[0].childs[4].type === 'item' &&
      result[0].childs[4].complete === true &&
      result[0].childs[5].type === 'item' &&
      result[0].childs[5].complete === true,
    ).toBeTruthy();
  });

  it.each<[string, boolean]>([
    ['【】 看书', false],
    ['- 【 】 看书', false],
    ['* 【x】 看书', true],
    ['+ 【 X 】 看书', true],
    ['- [] 看书', false],
    ['[x] 看书', true],
    ['* [ ] 看书', false],
    ['ToDo:看书', false],
    ['TODO： 看书', false],
    ['- todo 看书', false],
    ['* DONE: 看书', true],
    ['done：看书', true],
    ['DoNe 看书', true],
  ])('parses %s', (input, complete) => {
    const mdps = new Mdps();
    mdps.parse(input);
    expect(mdps.getResult()).toEqual([{
      type: 'task',
      level: 0,
      childs: [{
        type: 'item',
        complete,
        childs: [{ type: 'line', childs: [{ type: 'text', value: '看书' }] }],
      }],
    }]);
  });

  it('keeps nested tasks and inline formatting with CRLF line endings', () => {
    const mdps = new Mdps();
    mdps.parse('- [ ] parent\r\n  * 【】 **child**\r\n  done: second\r\n');
    const nested = mdps.getResult()[0].childs[0].childs[1];
    expect(nested.type).toBe('task');
    expect(nested.level).toBe(2);
    expect(nested.childs.map((item) => item.complete)).toEqual([false, true]);
    expect(nested.childs[0].childs[0].childs[0].type).toBe('bold');
  });

  it('keeps regular lists, links and words starting with task keywords', () => {
    const mdps = new Mdps();
    mdps.parse('* item\n* [x](url)\n- 【x] mixed\ntodolist\ndone!\n【】no space');
    const result = mdps.getResult();
    expect(result.map((item) => item.type)).toEqual(['ul', 'line', 'line', 'line']);
    expect(result[0].childs).toHaveLength(3);
    expect(result[0].childs[1].childs[0].childs[0].type).toBe('link');
  });

  it('leaves task markers inside fenced code as text', () => {
    const mdps = new Mdps();
    mdps.parse('```\nTODO：看书\n* 【x】 写笔记\n```');
    const code = mdps.getResult()[0];
    expect(code.type).toBe('code');
    expect(code.childs.map((line) => line.childs[0].value)).toEqual([
      'TODO：看书', '* 【x】 写笔记',
    ]);
  });
});
