import styled from "styled-components";

const ConsentBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const Prompt = styled.p`
  font-size: 1.05rem;
  line-height: 1.5;
  margin: 0;
`;

const DomainBadge = styled.span`
  font-family: monospace;
  font-size: 0.95rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border-light);
  padding: 2px 8px;
  border-radius: 6px;
`;

const ScopeList = styled.ul`
  background: var(--bg-secondary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  padding: 0.9rem 1.25rem 0.9rem 2rem;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  line-height: 1.45;
`;

const StatusMessage = styled.p`
  text-align: center;
  color: var(--text-secondary);
  padding: 1.5rem 0;
  margin: 0;
`;

const SignedInNote = styled.p`
  color: var(--text-muted);
  font-size: 0.9rem;
`;

export { ConsentBody, Prompt, DomainBadge, ScopeList, StatusMessage, SignedInNote };
