RajSee.adv.daylight = hour => {
  const { times } = RajSee.adv.sun;
  const time = Math.max(times[0], Math.min(times[times.length - 1], hour));
  let index = 0;
  while (index < times.length - 2 && time > times[index + 1]) index++;
  return {
    hour: time,
    index,
    blend: (time - times[index]) / (times[index + 1] - times[index])
  };
};
