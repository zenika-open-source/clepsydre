import { describe, it } from "node:test";
import assert from "node:assert";
import { updateTimer, updateBackground, parseDuration, resetBackground, getTimerButtonState, TIMER_BUTTON } from "../utils.mjs";

describe('Update timer', () => {
  describe('When remaining time is greater than 0', () => {
    [
      { timer: '00:00', time: 0 },
      { timer: '00:02', time: 2 },
      { timer: '01:01', time: 61 },
      { timer: '1440:01', time: 86401 }
    ].forEach(({ timer, time }) => {
      it(`with ${time} displays ${timer}`, () => {
        assert.equal(updateTimer(time), timer);
      })
    });
  });

  describe('When remaining time is less than 0', () => {
    [
      { timer: '00:00', time: -0 },
      { timer: '+00:02', time: -2 },
      { timer: '+01:01', time: -61 },
      { timer: '+1440:01', time: -86401 }
    ].forEach(({ timer, time }) => {
      it(`with ${time} displays ${timer}`, () => {
        assert.equal(updateTimer(time), timer);
      })
    });
  });
});

describe('updateBackground', () => {
  const settings = {
    firstThreshold: 0.3,
    secondThreshold: 0.6,
    thirdThreshold: 0.9
  };

  describe('with upward orientation', () => {
    const background = {
      style: {}, classList: { value: [] }
    };

    [
      { progress: 0.2, height: '20px', classe: 'start' },
      { progress: 0.5, height: '50px', classe: 'critical' },
      { progress: 0.8, height: '80px', classe: 'very-critical' },
      { progress: 0.95, height: '95px', classe: 'ending' }
    ].forEach(({ progress, height, classe }) => {
      it(`with a progress of ${progress}, it should update the background height to ${height} and pick class '${classe}'`, () => {
        updateBackground({ background, totalHeight: 100, totalWidth: 200, progress, settings: { ...settings, orientation: 'upward' } });
        assert.equal(background.style.height, height);
        assert.equal(background.style.width, '100%');
        assert.equal(background.classList.value.includes(classe), true);
      });
    });
  });

  describe('with right orientation', () => {
    const background = {
      style: {}, classList: { value: [] }
    };

    [
      { progress: 0.2, width: '40px', classe: 'start' },
      { progress: 0.5, width: '100px', classe: 'critical' },
      { progress: 0.8, width: '160px', classe: 'very-critical' },
      { progress: 0.95, width: '190px', classe: 'ending' }
    ].forEach(({ progress, width, classe }) => {
      it(`with a progress of ${progress}, it should update the background width to ${width} and pick class '${classe}'`, () => {
        updateBackground({ background, totalHeight: 100, totalWidth: 200, progress, settings: { ...settings, orientation: 'right' } });
        assert.equal(background.style.width, width);
        assert.equal(background.style.height, '100%');
        assert.equal(background.classList.value.includes(classe), true);
      });
    });
  });

  it('should fill upward by default when no orientation is set', () => {
    const background = {
      style: {}, classList: { value: [] }
    };

    updateBackground({ background, totalHeight: 100, totalWidth: 200, progress: 0.5, settings });

    assert.equal(background.style.height, '50px');
    assert.equal(background.style.width, '100%');
  });
});

describe('resetBackground', () => {
  it('Should clear the size and the state classes', () => {
    const background = {
      style: { height: '100px', width: '100px' }, classList: { value: ['ending'] }
    };

    resetBackground(background);

    assert.equal(background.style.height, '0px');
    assert.equal(background.style.width, '0px');
    assert.equal(background.classList.value, '');
  });
});

describe('getTimerButtonState', () => {
  it('Should show the start button in the initial state', () => {
    assert.equal(getTimerButtonState({ finished: false, isRunning: false }), TIMER_BUTTON.START);
  });

  it('Should show the pause button while the timer is running', () => {
    assert.equal(getTimerButtonState({ finished: false, isRunning: true }), TIMER_BUTTON.PAUSE);
  });

  it('Should show the restart button once the timer reaches zero', () => {
    assert.equal(getTimerButtonState({ finished: true, isRunning: true }), TIMER_BUTTON.RESTART);
    assert.equal(getTimerButtonState({ finished: true, isRunning: false }), TIMER_BUTTON.RESTART);
  });
});

describe('parseDuration', () => {
  describe('When there is no given duration', () => {
    it(`return default value`, () => {
      const duration = parseDuration();
      assert.equal(duration, 600);
    });
  });

  describe('When there is minutes only', () => {
    it(`When duration is equal to 0`, () => {
      it(`return default value`, () => {
        const duration = parseDuration('0m');
        assert.equal(duration, 600);
      });
    });

    it(`When duration is greater than 0`, () => {
      it(`return the parsed value`, () => {
        const duration = parseDuration('1m');
        assert.equal(duration, 60);
      });
    });
  });

  describe('When there is seconds only', () => {
    it(`When duration is equal to 0`, () => {
      it(`return default value`, () => {
        const duration = parseDuration('0s');
        assert.equal(duration, 600);
      });
    });

    it(`When duration is greater than 0`, () => {
      it(`return the parsed value`, () => {
        const duration = parseDuration('1s');
        assert.equal(duration, 1);
      });
    });
  });

  describe('When there are minutes and seconds only', () => {
    describe(`When duration is equal to 0`, () => {
      it(`return default value`, () => {
        const duration = parseDuration('0m0');
        assert.equal(duration, 600);
      });
    });

    describe(`When duration is greater than 0`, () => {
      describe(`When seconds suffix is given`, () => {
        it(`return the parsed value`, () => {
          const duration = parseDuration('61m12s');
          assert.equal(duration, 3672);
        });
      });

      describe(`When seconds suffix is not given`, () => {
        it(`return the parsed value`, () => {
          const duration = parseDuration('61m12');
          assert.equal(duration, 3672);
        });
      });

      describe(`When minutes are given after seconds`, () => {
        it(`return the parsed value`, () => {
          const duration = parseDuration('12s61m');
          assert.equal(duration, 3672);
        });
      });

      describe(`When : is used`, () => {
        it(`return the parsed value`, () => {
          const duration = parseDuration('61:12');
          assert.equal(duration, 3672);
        });
      });
    });
  });
});

