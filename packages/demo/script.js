import CardStack from 'card-stack';

document.addEventListener('DOMContentLoaded', (event) => {
  const stack = new CardStack('#stack1', {
    rotationMinMax: [-10, 10],
    changeRotationOnChange: true,
    randomSeed: 'stack',
  });

  document.getElementById('ButtonSetup')?.addEventListener('click', () => {
    stack.setup();
  });
  document.getElementById('ButtonNext')?.addEventListener('click', () => {
    stack.next();
  });
  document.getElementById('ButtonPrev')?.addEventListener('click', () => {
    stack.previous();
  });
  document.getElementById('ButtonGoTo')?.addEventListener('click', () => {
    stack.goTo(2);
  });
  document.getElementById('ButtonShow')?.addEventListener('click', () => {
    stack.show();
  });
  document.getElementById('ButtonHide')?.addEventListener('click', () => {
    stack.hide();
  });
  document.getElementById('ButtonStart')?.addEventListener('click', () => {
    stack.start();
  });
  document.getElementById('ButtonStop')?.addEventListener('click', () => {
    stack.stop();
  });
  document.getElementById('ButtonDestroy').addEventListener('click', () => {
    stack.destroy();
  });
});
