// PFRL race photos and videos used on the website. One entry per race ("season-round").
// hero: background strip of the "Latest result" card. feature: the "Photo of the race" card.
// cover: background of the "Next race" card before the race (for example the preview's cover image).
// media: everything in that race's gallery (photos and videos), in the order shown. Clicking the
//   photo of the race opens it. Each item: type "photo" (src, thumb) or "video" (youtube: the video
//   id, or url: a link to open), plus caption and credit.
// Only add media that Mark has approved, and always credit who made it.
const racePhotos = {
  "12-11": {
    "hero": { "src": "assets/photos/s12-r11-start.jpg", "alt": "The field through the first corners at Shanghai", "credit": "MagicNinja" },
    "feature": { "src": "assets/photos/s12-r11-photo-finish.jpg", "alt": "Ash and FreshOJ side by side at the finish line", "caption": "Ash and FreshOJ cross the line 0.027s apart in the fight for sixth", "credit": "MagicNinja" },
    "media": [
      { "type": "photo", "src": "assets/photos/s12-r11-photo-finish.jpg", "thumb": "assets/photos/s12-r11-photo-finish-thumb.jpg", "caption": "Ash and FreshOJ cross the line 0.027s apart in the fight for sixth", "credit": "MagicNinja" },
      { "type": "photo", "src": "assets/photos/s12-r11-start.jpg", "thumb": "assets/photos/s12-r11-start-thumb.jpg", "caption": "The field through the opening corners", "credit": "MagicNinja" },
      { "type": "photo", "src": "assets/photos/s12-r11-battle-1.jpg", "thumb": "assets/photos/s12-r11-battle-1-thumb.jpg", "caption": "Wheel to wheel at Shanghai", "credit": "MagicNinja" },
      { "type": "photo", "src": "assets/photos/s12-r11-battle-2.jpg", "thumb": "assets/photos/s12-r11-battle-2-thumb.jpg", "caption": "Side by side at Shanghai", "credit": "MagicNinja" },
      { "type": "photo", "src": "assets/photos/s12-r11-battle-3.jpg", "thumb": "assets/photos/s12-r11-battle-3-thumb.jpg", "caption": "Cadillac and Mercedes side by side", "credit": "MagicNinja" },
      { "type": "photo", "src": "assets/photos/s12-r11-cadillac.jpg", "thumb": "assets/photos/s12-r11-cadillac-thumb.jpg", "caption": "Cadillac in Shanghai", "credit": "MagicNinja" }
    ]
  }
};
