# Opal signature

The root layout also uses the supplied transparent PNG as the browser favicon and Apple touch icon, so all routes share the same mascot identity.

The supplied artwork is now the default mascot throughout the landing story, including decision previews. It keeps its original face and material rather than switching to the vector approximation. Hover tilt and scroll positioning animate the artwork as a whole. Decision labels remain interactive; modeled facial expressions are available in the optional 3D view, which is an interpretation rather than an exact match.

The user supplied an opal brand reference and transparent `aegora-brand-mark.png` on November 3, 2026. The PNG is copied unchanged to `public/aeri/aegora-brand-mark.png` and used in the shared wordmark and neutral layered mascot. Animated vector expressions and the procedural 3D model remain interpretations of the character.

Shared CSS variables in `src/app/globals.css` define indigo (#192b78), pearl (#f5f8ff), ice blue (#e5efff), lilac (#cab2f6), cyan (#a4e8f6), and readable secondary text (#526492). Landing chapters remain in this light opal family; decision controls retain distinct semantic accents. Login and signup use the same colors and wordmark.

The wordmark is live text with a lilac ribbon accent inspired by the reference, not an exact tracing of its lettering. Three.js materials use a cooler blue/lilac shell and a curved internal ribbon. Existing scroll and interaction behavior is retained.
