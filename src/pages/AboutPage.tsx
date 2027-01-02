import {
  AUTHORS,
  aboutHeading,
  initialsOf,
  instagramHandle,
  type Author,
} from "../lib/authors";

/**
 * One author: the portrait (or the initials it falls back to) beside
 * the label, name, role, biography and contact links. Two columns
 * from 640px up — portrait on the left — and a single centred column
 * below that, with the biography always left-aligned.
 */
function AuthorCard({ author }: { author: Author }) {
  return (
    <article className="rounded-2xl bg-[#eef0f5] p-6 sm:p-7">
      <div className="flex flex-col items-center gap-9 sm:flex-row sm:items-start sm:gap-7">
        <div className="flex size-35 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#14243b] sm:size-45">
          {author.photo ? (
            <img
              src={author.photo}
              alt={author.name}
              className="size-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="font-serif text-5xl font-bold text-[#f2c230]"
            >
              {initialsOf(author.name)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#14243b]/70">
            AUTHOR
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#14243b]">
            {author.name}
          </h2>
          <p className="mt-1.5 text-lg font-bold text-[#14243b]">
            {author.role}
          </p>

          {author.bio.length > 0 ? (
            <div className="mt-4 space-y-3.5 text-left text-base leading-[27px] text-[#14243b]">
              {author.bio.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          ) : null}

          {author.instagram || author.email ? (
            <p className="mt-3.5 text-base leading-[27px] text-[#14243b]">
              {author.instagram ? (
                <a
                  href={author.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  {instagramHandle(author.instagram)}
                </a>
              ) : null}
              {author.instagram && author.email ? " · " : null}
              {author.email ? (
                <a
                  href={`mailto:${author.email}`}
                  className="hover:underline"
                >
                  {author.email}
                </a>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** /about — the heading, its short yellow bar, and the author cards. */
export default function AboutPage() {
  return (
    <div>
      <h1 className="font-serif text-3xl font-bold text-[#14243b] sm:text-4xl">
        {aboutHeading()}
      </h1>
      <div className="mt-4 h-1 w-16 bg-[#f2c230]" aria-hidden="true" />

      <div className="mt-8 space-y-8">
        {AUTHORS.map((author) => (
          <AuthorCard key={author.name} author={author} />
        ))}
      </div>
    </div>
  );
}
