import { BRAND } from "@/brand";

/** "Bible" with a capital B and the i's dot set in the accent pink (the LIMN "tittle" treatment). */
export function Wordmark({ size = 15 }: { size?: number }) {
  const word = BRAND.wordmark;
  const i = word.indexOf("i");
  return (
    <span className="wordmark" style={{ fontSize: size }} aria-label={BRAND.name}>
      <span aria-hidden>
        {i < 0 ? word : (
          <>
            {word.slice(0, i)}
            <span className="tittle">ı<i /></span>
            {word.slice(i + 1)}
          </>
        )}
      </span>
    </span>
  );
}
