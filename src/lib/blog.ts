// Blog wording that depends on sign-off. The author is always the care team (Phase 3 decision, 4 Dec 2026).
// "From our doctors and dietitians" only when EVERY post is signed off by Dr. Rakesh AND has a reviewer who
// consented to be named; otherwise the plain care-team words.

export const AUTHOR = 'SugarCARE care team';

interface PostLike { signedOff: boolean; reviewedBy: string }
interface PersonLike { slug: string; name: string; consent: boolean }

export const reviewerShown = <P extends PersonLike>(post: PostLike, people: P[]): P | undefined =>
  post.reviewedBy ? people.find((p) => p.slug === post.reviewedBy && p.consent) : undefined;

const allReviewed = (posts: PostLike[], people: PersonLike[]) =>
  posts.length > 0 && posts.every((p) => p.signedOff && reviewerShown(p, people));

export const blogHeading = (posts: PostLike[], people: PersonLike[]) =>
  allReviewed(posts, people) ? 'From our doctors and dietitians' : 'From the SugarCARE care team';

export const blogLead = (posts: PostLike[], people: PersonLike[]) =>
  allReviewed(posts, people)
    ? 'Written in plain words by our doctors and dietitians. Each article is reviewed by a doctor before it goes live.'
    : 'Health articles in plain words from the SugarCARE care team.';
