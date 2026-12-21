---
title: What Is FMCW Radar? A Plain-English Explainer for Facility Managers
seoTitle: What Is FMCW Radar? A Facility Manager's Guide
description: FMCW radar measures distance by sweeping a radio signal and timing its echo. A plain-English guide to uses, limits and questions to ask suppliers.
date: 2026-12-21
keywords: what is FMCW radar, FMCW radar explained, 24 GHz radar sensor, industrial radar sensor, radar vehicle detection, radar door sensor
about: FMCW radar, 24 GHz radar sensor, IndusEye RS3
---

**Short answer:** FMCW stands for frequency-modulated continuous-wave. An FMCW radar sends out a continuous radio signal whose frequency sweeps up and down. It compares the echo with the outgoing signal to work out how far away an object is. For facilities, that means a sensor that can detect a stopped vehicle, report its distance, and keep working in steam, spray, darkness or glare.

## How does FMCW radar measure distance?

FMCW radar measures distance by comparing the frequency it is sending now with the frequency of the echo coming back. Here is the process in four steps:

1. **Sweep.** The sensor transmits a radio signal that changes frequency at a steady, known rate.
2. **Echo.** The signal bounces off a vehicle, door or wall and returns.
3. **Compare.** While the echo was travelling, the outgoing signal moved to a new frequency. The gap between the two is called the beat frequency.
4. **Convert.** A bigger gap means a longer trip, so the sensor turns that gap into a distance.

Think of a siren that rises steadily in pitch. If you hear its echo at a lower pitch than the siren has now, the difference tells you how long the echo took.

This matters because radio waves are fast. An echo from 2 m away returns in about 13 billionths of a second. Measuring a frequency gap is easier than timing that directly.

## How is FMCW different from a simple motion sensor?

An FMCW radar can detect an object that has stopped, while a basic Doppler motion sensor only responds to movement. That is the most useful difference for doors and bays, where vehicles often sit still in the opening.

| | Doppler motion radar | FMCW radar | Photo-eye |
| --- | --- | --- | --- |
| What it senses | Movement | Distance, and often movement too | A broken or reflected light beam |
| Detects a stopped vehicle | Not reliably | Yes, if set up for it | Yes, if it sits in the beam |
| Reports distance | No | Yes | Not in basic models |
| Works in the dark | Yes | Yes | Yes |
| Affected by sun glare | No | No | Can be |
| Affected by steam and mist | Little | Little | Often |

Distance also lets the system ignore things. An installer can set a detection zone, so a vehicle inside it counts and a wall behind it does not.

## What does the 24 GHz number mean?

24 GHz is the radio frequency the sensor uses, and it sets the wavelength at about 12.5 mm. Fog and steam droplets are far smaller than that, so the wave mostly passes them. Light has a much shorter wavelength, so the same droplets scatter it.

You may also see 60 GHz and 77 GHz sensors. Higher bands can often separate objects that are closer together. A higher number is not automatically better, so match the sensor to the job.

## What can FMCW radar not do well?

FMCW radar has real limits, and a good supplier will tell you about them. Plan for these:

- **Thick water or ice on the sensor face.** Airborne mist has little effect, but a solid layer weakens the signal.
- **Metal reflections.** Steel doors, racks and walls can bounce the signal and create false echoes. Aiming and zone setup matter.
- **Identification.** Radar tells you something is there and how far away. It does not read a plate or recognize a vehicle by itself.
- **People and vehicles.** Radar reflects from both, so the zone must be set for what you want to detect.
- **Personnel safety.** A detection sensor is not automatically a certified safety device. Keep required safety edges and guards in place.

## Where does FMCW radar make sense in a facility?

It makes sense wherever light-based sensors get dirty, wet or blinded, or where cutting pavement is a problem. Common places include:

- **Car wash bays**, where foam and steam [trigger photo-eyes](/blog/car-wash-photo-eye-false-triggers-24ghz-radar/).
- **Fleet and transit bays**, where vehicles stop under or near a door.
- **Loading docks**, where sun, rain and fog change through the day.
- **Perimeter gates**, where freeze-thaw cycles [damage ground loops](/blog/radar-vs-inductive-ground-loops-canadian-winter-gates/).

Our product for these sites is [IndusEye RS3](/products/sensing-unit/), a sensing and access controller. It pairs 24 GHz FMCW radar with an HD cat-eye optical sensor that visually confirms entry clearance. Its stated detection distance is up to 2 m, so it suits close-range entrances rather than wide yards. It connects through PLC, CAN bus and relay interfaces.

Two deployments show the technology at work. In a commercial car wash rollout, RS3 replaced photoelectric sensors across 34 bays, with 99.98% vehicle detection accuracy under heavy foam. At a commercial fleet depot gate, it replaced ground loops and recorded zero cold-weather misfires down to -35°C. Both are in our [case studies](/portfolio/). Results at your site will depend on layout, traffic and climate.

## What should you ask before buying an FMCW radar sensor?

Ask about your site first and the radar second. These seven questions cover most of it:

1. What is the stated detection distance, and does it fit my opening?
2. Will it hold detection on a stopped vehicle?
3. How is the detection zone set, and who adjusts it?
4. Which outputs does it have, and do they match my controller?
5. What happens if the sensor loses power or its view is blocked?
6. Is it certified for radio use in Canada?
7. Can I trial it beside my current sensor?

## FAQ

### What does FMCW stand for?

FMCW stands for frequency-modulated continuous-wave. The radar transmits continuously while its frequency sweeps, rather than sending short pulses.

### Can FMCW radar detect a vehicle that is not moving?

Yes. It measures distance, not only movement, so a parked vehicle still returns an echo. The sensor must be set up to hold that detection.

### Does FMCW radar work in fog, steam and rain?

Yes, in most conditions. At 24 GHz, airborne droplets have little effect over short distances. Keep the sensor face clear of ice, slush and standing water.

### Does radar record video of people?

No. Radar alone returns echoes and distances, not pictures. Some products, including IndusEye RS3, also have an optical sensor, so ask how its images are handled.

### How can I try FMCW radar at my facility?

IndusEye RS3 is offered as a 30-day on-site pilot unit. [Contact the team](/contact/) with your door or bay layout to check the fit.
