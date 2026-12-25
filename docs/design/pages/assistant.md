# Assistant

Job: get people to the right home, answer or page by asking. · Users: renters who would rather say it than set filters; anyone stuck.

## Where it is

| Place                                                                                          | Why                                                                                         |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Hero of the landing: the "Ask bharaghor" pill swaps the search for one line                    | People arrive with a sentence in mind                                                       |
| Wide screens: a midnight pill at the bottom right of every page; on the landing after the hero | Help is expected there ([LogRocket](https://blog.logrocket.com/ux-design/ai-ui-placement/)) |
| Phones: in the tab bar                                                                         | The corner belongs to the thumb and the tab bar                                             |

## What it shows

| Section    | Question it answers     | Pattern                                                                            | Reference                                                                                                                                                |
| ---------- | ----------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| News card  | "Did anything come up?" | Homes the person's alerts found, first                                             |                                                                                                                                                          |
| Start      | "What can I ask?"       | Four real examples to press; on a home's page, about that home                     | [NN/g, chatbots](https://nngroup.com/articles/ai-chatbots-design-guidelines), [prompt suggestions](https://www.nngroup.com/articles/prompt-suggestions/) |
| Answer     | "Which ones?"           | Plain sentence, then up to three homes with photo, full cost and last confirmation | [Real-estate assistant slideover, Dribbble](https://dribbble.com/atippins)                                                                               |
| Next steps | "And cheaper?"          | At most two chips that change this search                                          | NN/g, as above                                                                                                                                           |
| Alert      | "Nothing fits"          | The alert button for exactly this search                                           |                                                                                                                                                          |
| Note       | "Who is answering?"     | One line: automatic, or worded by Gemini, with the Privacy link                    |                                                                                                                                                          |

## Bold moment

The page behind follows the talk: on the results page every answer changes the list and the map beside the panel.

## Rules

- Our own mark (a To-Let board that talks). No sparkles, gradient or typing theatre.
- The panel does not cover the page on wide screens and does not close on a click outside it. Escape closes it and focus goes back.
- It never says a home is good or safe. It shows the checks and dates.

## States

start · thinking · answer · nothing found · did not understand · offline · too many questions · failed, with Try again · news

## Weight

The panel, its words and Zod load when it opens. Every page carries only the button.
