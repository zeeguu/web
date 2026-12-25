import styled from "styled-components";

export const InfoPageContainer = styled.article`
  max-width: 680px;
  margin: 48px auto;
  padding: 0 24px 64px;
  font-size: 1rem;
  line-height: 1.7;
  color: var(--text-primary);

  h1 {
    font-size: 1.9rem;
    line-height: 1.25;
    margin: 0 0 1.25rem;
    font-weight: 700;
  }

  h2 {
    font-size: 1.35rem;
    line-height: 1.3;
    margin: 2.25rem 0 0.75rem;
    font-weight: 700;
  }

  h3 {
    font-size: 1.15rem;
    line-height: 1.35;
    margin: 1.75rem 0 0.6rem;
    font-weight: 600;
  }

  p {
    margin: 0 0 1rem;
  }

  ul,
  ol {
    margin: 0 0 1.25rem;
    padding-left: 1.4rem;
  }

  li {
    margin-bottom: 0.55rem;
  }

  code {
    background: var(--bg-secondary);
    border: 1px solid var(--border-light);
    border-radius: 4px;
    padding: 0.1em 0.38em;
    font-size: 0.88em;
  }
`;

export const HeroIllustration = styled.div`
  text-align: center;
  margin-bottom: 28px;

  img {
    max-width: 280px;
    width: 100%;
    height: auto;
  }

  & + h2 {
    font-size: 1.9rem;
    line-height: 1.25;
    margin: 0 0 1.25rem;
  }
`;
