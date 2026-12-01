import { flagUmbilicalDoppler, flagUrineDipstick } from './obstetricEngine';

export function runObstetricEngineUnitTests(): boolean {
  // Doppler: no values → not abnormal
  const d0 = flagUmbilicalDoppler(32);
  if (d0.abnormal !== false) throw new Error('flagUmbilicalDoppler(32) should not be abnormal');

  // Doppler: S/D 2.1 at week 24 (early, naturally higher) → not abnormal
  const d1 = flagUmbilicalDoppler(24, 2.1);
  if (d1.abnormal !== false) throw new Error('flagUmbilicalDoppler(24, 2.1) early-GA should not be abnormal');

  // Doppler: S/D 3.6 at week 34 → abnormal, message mentions bác sĩ
  const d2 = flagUmbilicalDoppler(34, 3.6);
  if (d2.abnormal !== true) throw new Error('flagUmbilicalDoppler(34, 3.6) should be abnormal');
  if (!/bác sĩ/.test(d2.message)) throw new Error('flagUmbilicalDoppler message should mention bác sĩ');

  // Doppler: PI 1.6 at week 34 → abnormal
  const d3 = flagUmbilicalDoppler(34, undefined, 1.6);
  if (d3.abnormal !== true) throw new Error('flagUmbilicalDoppler(34, undefined, 1.6) should be abnormal');

  // Urine: nothing / neg → not positive
  const u0 = flagUrineDipstick();
  if (u0.proteinPositive !== false) throw new Error('flagUrineDipstick() proteinPositive should be false');
  if (u0.glucosePositive !== false) throw new Error('flagUrineDipstick() glucosePositive should be false');

  const u1 = flagUrineDipstick('neg', 'neg');
  if (u1.glucosePositive !== false) throw new Error("flagUrineDipstick('neg','neg') glucosePositive should be false");

  // Urine: protein 2+ → proteinPositive, message mentions bác sĩ
  const u2 = flagUrineDipstick('2+');
  if (u2.proteinPositive !== true) throw new Error("flagUrineDipstick('2+') proteinPositive should be true");
  if (!/bác sĩ/.test(u2.message)) throw new Error("flagUrineDipstick('2+') message should mention bác sĩ");

  return true;
}
