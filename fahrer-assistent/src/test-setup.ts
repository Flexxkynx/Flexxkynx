// jsdom kennt kein Scrollen – für Tests stillschweigend ersetzen
window.scrollTo = (() => {}) as typeof window.scrollTo
