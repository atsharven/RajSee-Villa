// NOAA approximate solar coordinates. Local clock is IST, model north is -X.
RajSee.adv.sun = (() => {
  const rad = Math.PI / 180;
  const latitude = 26.45 * rad;
  const times = [9, 12.5, 16.5];
  function direction(hour, dayOfYear = 314) {
    const yearAngle = 2 * Math.PI / 365 * (dayOfYear - 1 + (hour - 12) / 24);
    const c = Math.cos(yearAngle), s = Math.sin(yearAngle);
    const c2 = Math.cos(2 * yearAngle), s2 = Math.sin(2 * yearAngle);
    const equation = 229.18 * (0.000075 + 0.001868*c - 0.032077*s - 0.014615*c2 - 0.040849*s2);
    const declination = 0.006918 - 0.399912*c + 0.070257*s - 0.006758*c2 + 0.000907*s2
      - 0.002697*Math.cos(3*yearAngle) + 0.00148*Math.sin(3*yearAngle);
    const angle = (hour * 15 + (equation + 4*74.64 - 330) / 4 - 180) * rad;
    const east = -Math.cos(declination) * Math.sin(angle);
    const north = Math.cos(latitude)*Math.sin(declination) - Math.sin(latitude)*Math.cos(declination)*Math.cos(angle);
    const up = Math.sin(latitude)*Math.sin(declination) + Math.cos(latitude)*Math.cos(declination)*Math.cos(angle);
    return [-north, up, east];
  }
  return { direction, times };
})();
