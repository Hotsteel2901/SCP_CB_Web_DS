(function (S) {
  // Accumulate fractional ticks, cap catch-up after stalls, abandon debt on pause.
  S.createClock = function () {
    let previous = null, credit = 0;
    function reset() { previous = null; credit = 0; }
    function advance(now, step) {
      if (previous === null) { previous = now; return 0; }
      const elapsed = Math.max(0, now - previous) / 1000;
      previous = now;
      credit += Math.min(8, elapsed * 60);
      while (credit >= 1 - 1e-9) {
        credit -= 1;
        if (step(1 / 60) === false) { reset(); break; }
      }
      return elapsed;
    }
    return { reset, advance };
  };

  S.frameStats = function () {
    const samples = new Float64Array(300);
    let count = 0, next = 0;
    return {
      add(dt) {
        if (!(dt > 0)) return;
        samples[next] = dt;
        next = (next + 1) % samples.length;
        count = Math.min(count + 1, samples.length);
      },
      read() {
        if (!count) return null;
        const sorted = samples.slice(0, count).sort();
        const slow = Math.ceil(count / 100);
        const sum = (a,b) => a+b;
        return {count, fps:count / sorted.reduce(sum,0),
          p99:1000 * sorted[Math.ceil(count*.99)-1],
          low:slow / sorted.subarray(count-slow).reduce(sum,0)};
      }
    };
  };
})(typeof module === 'object' ? module.exports : window.SCP);
