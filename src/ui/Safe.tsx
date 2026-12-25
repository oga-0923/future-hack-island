// 思わぬ不具合で画面が止まったときの受け皿。記録を守ってから、開き直せるようにする
import { Component, type ReactNode } from 'react';
import { useGame } from '../store';
import { download } from './backup';

export const Sorry = () => (
  <section className="sorry" role="alert">
    <h2>画面を表示できなくなった</h2>
    <p>記録は、この端末に残っています。まず開き直してみてください。直らないときは、ブラウザを新しくするか、別のブラウザを試してください。</p>
    <div className="row"><button className="main" onClick={() => location.reload()}>開き直す</button><button onClick={() => download(useGame.getState().save)}>記録をファイルに保存</button></div>
  </section>
);
export class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError = () => ({ bad: true });
  render() {
    if (!this.state.bad) return this.props.children;
    return <Sorry />;
  }
}
