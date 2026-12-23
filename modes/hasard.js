// Mode « hasard » : les questions mélangées, dans un ordre différent à chaque ouverture.
export default (questions) => questions
  .map((question) => ({ question, tirage: Math.random() }))
  .sort((a, b) => a.tirage - b.tirage)
  .map(({ question }) => question);
