export interface LineSettings {
  perScreen: 1 | 2 | 3 // cards shown at once in full screen
  seconds: number // seconds per slide
  auto: boolean // auto-advance the slideshow
}
export const DEFAULT_LINE_SETTINGS: LineSettings = { perScreen: 3, seconds: 10, auto: true }
