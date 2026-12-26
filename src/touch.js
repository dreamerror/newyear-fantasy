import { held, screen, cursor, resize } from './core.js';
import { game, options, promptText } from './state.js';
import { maps } from './story.js';
import { objective, queue, memoryReadout } from './world.js';
import { combatReadout } from './battle.js';

let touchOn = false,
  touchTitle,
  touchBody,
  backLabel;
const pressed = new Map();
function releaseTouch() {
  for (const b of pressed.values()) {
    b.classList.remove('pressed');
    held.delete(b.dataset.key);
  }
  pressed.clear();
}

function setupTouch(press) {
  const panel = document.getElementById?.('controller');
  if (!panel) return;
  const coarse = matchMedia('(pointer: coarse)');
  const detect = () => {
    releaseTouch();
    touchOn =
      coarse.matches ||
      !!navigator.userAgentData?.mobile ||
      (navigator.maxTouchPoints > 0 &&
        (matchMedia('(hover: none)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)));
    document.body.classList.toggle('touch', touchOn);
    resize();
  };
  coarse.addEventListener('change', detect);
  detect();
  touchTitle = panel.querySelector('strong');
  touchBody = panel.querySelector('#readout span');
  backLabel = panel.querySelector('#actions div:last-child span');
  for (const button of panel.querySelectorAll('button')) {
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      button.classList.add('pressed');
      pressed.set(e.pointerId, button);
      press(button.dataset.key);
    });
    const up = (e) => {
      if (!pressed.delete(e.pointerId)) return;
      if ([...pressed.values()].includes(button)) return;
      button.classList.remove('pressed');
      held.delete(button.dataset.key);
    };
    button.addEventListener('pointerup', up);
    button.addEventListener('lostpointercapture', up);
    button.addEventListener('pointercancel', up);
    // Assistive activation without a pointer.
    button.addEventListener('click', (e) => {
      if (e.detail === 0) {
        press(button.dataset.key);
        held.delete(button.dataset.key);
      }
    });
  }
  document.addEventListener('visibilitychange', releaseTouch);
  window.addEventListener('resize', releaseTouch);
  new ResizeObserver(resize).observe(document.querySelector('canvas'));
}

function touchText() {
  switch (screen) {
    case 'title':
      return ['Новогодняя фантазия', ['Новая игра', 'Продолжить', 'Роглайк-Башня'][cursor]];
    case 'world':
      return [maps[game.map].name, objective()];
    case 'talk':
      return [queue[0][0], queue[0][1].join(' ')];
    case 'choice':
      return [promptText, options[cursor]?.[0]];
    case 'battle':
    case 'effect':
    case 'qte':
      return combatReadout();
    case 'puzzle': {
      const [instruction, signals] = memoryReadout();
      return [instruction, signals.join('  ')];
    }
    case 'circuit':
      return ['Питание маяка', 'Стрелки для выбора, A для поворота'];
    case 'map':
      return [maps[game.map].name, objective()];
    case 'victory':
      return ['Победа!', 'A  Дальше'];
    case 'defeat':
      return ['Отряд пал', 'A  Повторить     B  Выйти'];
    case 'ending':
      return ['С Новым годом!', window.GIFT_MESSAGE];
    default:
      return ['', ''];
  }
}
function updateTouch() {
  if (!touchOn) return;
  const label = screen === 'world' ? 'Меню' : 'Назад';
  if (backLabel.textContent !== label) backLabel.textContent = label;
  if (innerWidth > innerHeight) return;
  const [a, b] = touchText();
  if (touchTitle.textContent !== a) touchTitle.textContent = a;
  if (touchBody.textContent !== b) {
    touchBody.textContent = b;
    touchBody.parentElement.scrollTop = 0;
  }
}
export { setupTouch, releaseTouch, updateTouch };
