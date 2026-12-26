# Energy budget sheet

From `node tools/balance.js budget`. No game numbers were changed. Assumptions: the craft stands still and is not hit (so no shield recharge cost); full fire is every weapon that can pay its shot, on average aim time plus cooldown, treated as a continuous drain; "full fire to 30%" starts full; "30% to 65%" is without firing. The loadouts are `sheetLoadouts` in `catalog.js`.

## Three findings

1. **Some ships can never recharge.** A Firefly with no reactor, and a Raptor with four C1 cannons, a shield and one C1 reactor, have no surplus energy. Once low, they stay low (without switching parts off).
2. **No armed ship on the list can keep firing.** Surplus pays for at most 28% of the full fire rate, and full fire reaches 30% energy in 1 to 6 minutes. The Raptor with a C2 large cannon and a C1 reactor gets 2%, and takes about 56 minutes to recharge.
3. **"Never runs short" only happens to ships that cannot shoot.** A C2 medium cannon needs 400 energy per shot; the listed Firefly (205) and Raptor (230) cannot hold that, even with a reactor and battery.

## Table

| Hull and equipment | Capacity | Gen /s | Upkeep still / moving | Shots/min paid (full fire) | Full fire to 30% | 30% to 65% |
|---|---|---|---|---|---|---|
| firefly: c1_cannon, c1_shield | 100 | 0 | 0.2 / 0.2 | 0 (2) | 95 s | never |
| firefly: c1_cannon, c1_shield, c1_reactor, c1_battery | 205 | 0.35 | 0.2 / 0.2 | 0.56 (2) | 374 s | 478 s |
| firefly: c1_cannon, c1_cannon, c1_shield, c1_reactor, c1_battery | 205 | 0.35 | 0.25 / 0.25 | 0.37 (4) | 148 s | 718 s |
| firefly: c2_medium_cannon, c1_shield, c1_reactor, c1_battery (**1 weapon cannot fire**) | 205 | 0.35 | 0.35 / 0.35 | 0 (0) | never | never |
| raptor: c1_cannon, c1_cannon, c1_cannon, c1_cannon, c1_shield, c1_reactor, c1_battery | 235 | 0.35 | 0.35 / 0.5 | 0 (8) | 77 s | never |
| raptor: c2_medium_cannon, c2_reactor, c1_battery (**1 weapon cannot fire**) | 230 | 4 | 0.2 / 0.35 | 0 (0) | never | 21 s |
| raptor: c2_large_cannon, c2_battery, c1_reactor, c1_battery | 1435 | 0.35 | 0.2 / 0.35 | 0.01 (0.52) | 131 s | 3348 s |
| bastion: c1_cannon, c1_cannon, c1_shield, c1_shield, c1_reactor, c1_reactor, c1_battery, c1_battery | 350 | 0.7 | 0.4 / 0.6 | 1.12 (4) | 320 s | 408 s |
| bastion: c2_small_cannon, c2_small_cannon, c2_small_cannon, c2_small_cannon, c2_reactor, c2_battery, c1_reactor | 1345 | 4.35 | 0.4 / 0.6 | 3.39 (18.46) | 54 s | 119 s |
