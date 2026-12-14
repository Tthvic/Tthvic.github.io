# Optional sections

Add one object per row to `content/extras.json`. Keep the array empty (`[]`) to hide the entire area. Empty sections are omitted. The page groups rows by section in the order below, keeping your file order within each group.

| Required `section` value | Heading |
| --- | --- |
| `experience` | Experience |
| `projects` | Projects |
| `service` | Academic Service |
| `awards` | Awards |

Each row also needs a `title`. Optional fields include a display date or range in `date`, a short description in `detail` and a full HTTP or HTTPS link in `url`. Use plain text strings throughout. The link, if present, applies to the title.

This fictional example is for the format only.

```json
[
  {
    "section": "projects",
    "title": "Example project",
    "date": "2025–2026",
    "detail": "One sentence about the project.",
    "url": "https://example.org/"
  }
]
```
