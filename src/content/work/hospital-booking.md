---
slug: hospital-booking
order: 4
title: "Hospital Booking"
eyebrow: "Case study · Healthcare"
answer: "Redesigned how patients book a hospital appointment: three short steps, two details to fill in, and a pass that tells them when to arrive."
tile: sand
chips: ["UX Designer", "Self-initiated concept"]
scope: ["Mobile UX", "Accessibility", "Working prototype"]
overview: "A concept for Shija Hospitals, a hospital in Imphal, Manipur. I redesigned booking from the homepage to the confirmation as a working prototype, for patients and for the relatives who often book for them."
hero:
  image: "../../assets/work/hospital-booking/hero-poster.png"
  imageAlt: "A family at home using the booking: a daughter on the homepage at her desktop, a son choosing a doctor on an iPad, and a grandmother looking at her booked pass on her phone"
  video: "/video/hospital-booking/hero.mp4"
summary:
  problem: "The hospital's online booking form asked for a long list of personal details on its first screen, before a patient could choose a doctor or a time."
  did: "Designed a three-step booking flow, a set of reusable cards, chips and buttons, and a working prototype that covers changes, cancellations and a doctor being away."
  result: "In the prototype, a patient can choose a doctor, a day and an arrival time, and book with only a name and a mobile number."
problem:
  body:
    - "Booking started with paperwork. The form asked for personal details first, and choosing a doctor or a time came later. That is hard for an older patient on a phone, and for a son or daughter booking on their behalf."
  visual: null
decisions:
  - label: "Start with the doctor, not the form"
    claim: "Start with the doctor, not the form"
    body:
      - "Departments have their own colour and icon, and each doctor's card shows the next free times. Tapping a time goes straight to the last step."
    visual:
      type: motion
      src: "../../assets/work/hospital-booking/booking-video.png"
      alt: "Booking on a phone: choosing Skin, tapping a free time on a doctor's card, entering a name and mobile number, and getting the booked pass"
      video: "/video/hospital-booking/booking.mp4"
  - label: "Give an arrival time, not a vague slot"
    claim: "Give an arrival time, not a vague slot"
    body:
      - "Patients pick a half-hour window to arrive in. Full times stay visible but can't be chosen, so nobody picks a time that isn't there."
    visual:
      type: screen
      src: "../../assets/work/hospital-booking/time.png"
      alt: "Choose a time screen with a row of days and half-hour arrival times, one of them marked Full"
  - label: "Turn the confirmation into a pass"
    claim: "Turn the confirmation into a pass"
    body:
      - "It puts the arrival time, queue number, room and what to bring in one place. If the doctor is away, the patient gets a new time to accept."
    visual:
      type: screen
      src: "../../assets/work/hospital-booking/pass.png"
      alt: "Booked appointment shown as a tear-off pass with the arrival time, doctor, room, queue number and patient details"
  - label: "Let people choose their text size"
    claim: "Let people choose their text size"
    body:
      - "Standard suits most people, and Large and Extra large are one tap away. An Emergency button stays on every screen."
    visual:
      type: screen
      src: "../../assets/work/hospital-booking/text-size.png"
      alt: "Homepage in large text with the text size menu open, offering Standard, Large and Extra large"
outcome:
  - { value: 2, label: "details to fill in", meaning: "Only the patient's name and a mobile number, plus your own name if you book for someone else." }
  - { value: 3, label: "text sizes on every screen", meaning: "Every screen works at Standard, Large and Extra large, on phones as narrow as 320px." }
  - { label: "A working prototype", meaning: "Booking, changing, cancelling and a doctor being away all work, and every screen passes automated accessibility checks." }
tryIt:
  href: "https://shija-booking-prototype.vercel.app"
  label: "Try the live prototype"
---
