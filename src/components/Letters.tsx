/**
 * Text of which every letter can move by itself, for Dan to walk on. It is read
 * out, and copied, as a whole.
 */
export function Letters({ text }: { text: string }) {
  return (
    <>
      <span class="visually-hidden">{text}</span>
      <span class="letters" aria-hidden="true">
        {text.split(' ').map((word, index, words) => (
          <span class="letters__word" key={index}>
            {[...(index < words.length - 1 ? `${word} ` : word)].map((letter, place) => (
              <span class="letter" key={place}>
                {letter}
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}
