/* ============================================================================
   gaslight-1891 交互链路测试
   契约：运行结束后把结果写进 document.body[data-test-result]
   格式：'OK:...' / 'XX:...'，多项用 ' ;; ' 分隔（flow-test.ps1 会据此判定）
   ========================================================================== */
(async function () {
  const out = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const snap = () => document.body.dataset.state + '|' + document.body.dataset.case + '|' + location.hash;
  const chk = (label, want) => {
    const got = snap();
    out.push((got.indexOf(want) === 0 ? 'OK:' : 'XX:') + label + ' = ' + got);
  };

  const errs = [];
  window.addEventListener('error', (e) => errs.push(String(e.message)));

  try {
    await sleep(700);
    chk('1 初始板面', 'board||#/');

    document.querySelector('#case-1 .paper__hit').click();
    await sleep(1100);
    chk('2 点开报纸 1', 'focused|1|#/case/1');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(1100);
    chk('3 ESC 退回板面', 'board||#/');

    document.querySelector('#case-3 .paper__hit').click();
    await sleep(1100);
    chk('4 点开报纸 3', 'focused|3|#/case/3');

    const close = document.querySelector('#case-3 .paper__close');
    close.click();
    await sleep(1100);
    chk('5 关闭按钮退回', 'board||#/');

    // 直接以 hash 进入（刷新/粘链接）
    location.hash = '#/case/4';
    await sleep(1100);
    chk('6 hash 直达报纸 4', 'focused|4|#/case/4');

    // 焦点：打开后应落在文章标题上
    const title = document.querySelector('#case-4 .article__title');
    const ae = document.activeElement;
    out.push((ae === title ? 'OK:' : 'XX:') + '7 焦点在文章标题 = ' + (ae && (ae.tagName + '.' + ae.className)) +
      ' / title=' + (title ? (title.tagName + ' tabindex=' + title.getAttribute('tabindex') + ' rects=' + title.getClientRects().length + ' inertAncestor=' + !!title.closest('[inert]')) : 'null'));
  } catch (e) {
    out.push('XX:脚本异常 = ' + e.message);
  }

  out.push('附注:运行期错误 = ' + (errs.join(';') || '无'));
  document.body.setAttribute('data-test-result', out.join(' ;; '));
})();
