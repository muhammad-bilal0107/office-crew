# Office Crew: Employee Management System

A small web app for an office. Employees check in, see their tasks and see their salary. The boss approves check-ins, assigns tasks, adds staff and updates salaries.

**Course project:** Software Construction and Development, SMIU
**Instructor:** Miss Mahnoor
**Group:** Muhammad Bilal (BSE-24S-043), Ahmed Rafay (BSE-23F-049)

## Run the app

Open `index.html` in a browser. Nothing needs to be installed.

## Run the unit tests

Install Node.js 18 or newer, open a terminal in this folder and run:

```
npm test
```

## Code structure

| File | Job |
|---|---|
| `index.html` | Page skeleton |
| `css/style.css` | Colours, layout, mobile view |
| `js/rules.js` | Office rules, input validation, assertions |
| `js/storage.js` | Save and load data, check for damaged data |
| `js/graphics.js` | Ring and bar chart on the canvas |
| `js/views.js` | Data to HTML |
| `js/app.js` | Buttons, forms, error handling, undo |
| `tests/` | 18 unit tests |

## Limits of this prototype

- There is no password. The user is chosen from a list.
- The Wi-Fi network is chosen from a list, because a browser cannot read the Wi-Fi name.
- Data stays in one browser (localStorage). There is no server or online database.
- The weekly chart shows sample figures.

## Acknowledgements

- The idea and office rules are inspired by Crew by Pixaryah (crew.pixaryah.com). This is a separate prototype and contains no code from Crew.
- Claude (AI assistant by Anthropic) was used to write code, tests and documentation.
- Documentation used: MDN Web Docs, Node.js test runner docs.
- No external libraries are used.
