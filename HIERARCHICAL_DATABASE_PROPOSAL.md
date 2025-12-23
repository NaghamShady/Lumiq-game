# Hierarchical Database Structure Proposal

## Current Structure (Flat)
```
users/
  {userId}/
levelAttempts/
  {docId}/
elementActions/
  {docId}/
simulations/
  {docId}/
hints/
  {docId}/
```

## Proposed Structure (Hierarchical)
```
users/
  {userId}/                    # User profile document
    levelAttempts/            # Sub-collection: User's level attempts
      {docId}/
    elementActions/           # Sub-collection: User's element actions
      {docId}/
    simulations/              # Sub-collection: User's simulations
      {docId}/
    hints/                    # Sub-collection: User's hints
      {docId}/
    progress/                 # Sub-collection: User's progress (or document)
      {docId}/
```

## Benefits
✅ **Clean Organization**: All user data under their user document
✅ **Easy Navigation**: Click user → See all their data
✅ **Better Security**: Can set Firestore rules per user
✅ **Scalable**: Each user's data is isolated
✅ **Intuitive**: Matches how you think about the data

## Implementation
- Update save functions to use `users/{userId}/levelAttempts` instead of `levelAttempts`
- Update query functions to query user sub-collections
- Keep `userEvents` at root level (or move to user sub-collection)

