# Code Review

## Sample A: UserController: N+1 Query Problem

### What is wrong

- This is an N+1 query problem.
- The code loads all users with `findAll()`.
- After that, it runs additional queries inside the loop for each user.
- Based on the description, those per-user queries are:
  - login history
  - study assignments
  - pending tasks

- That means the total number of queries increases directly with the number of users returned.
- The controller is also taking on data access responsibility.
- That is not ideal for a controller. A controller should generally coordinate the request and response flow, not contain repository-heavy logic.

### Query count for 100 users

- 1 query to load all users with `findAll()`
- 100 users × 3 additional queries each
- **Total: 301 queries**

### Why is this important?

- The performance cost grows linearly as the number of users increases.
- What looks acceptable with a small dataset can become noticeably slow in production.
- This also puts unnecessary load on the database.
- It makes the endpoint less predictable under larger datasets.

### Improved approach

- Move the data retrieval into a dedicated service or repository layer.
- Load the users first.
- Collect all user IDs.
- Fetch related data in batches instead of one user at a time.
- Group the results in memory and build the response from that.
- That keeps the query count fixed rather than scaling with the number of users.

```php
<?php
// UserController.php
#[Route('/api/users/with-activity', methods: ['GET'])]
public function getUsersWithActivity(UserActivityService $activityService): JsonResponse
{
    return $this->json($activityService->getUsersWithActivity());
}
```

```php
<?php
// UserActivityService.php
class UserActivityService
{
    public function __construct(
        private UserRepository $userRepository,
        private LoginHistoryRepository $loginHistoryRepository,
        private StudyAssignmentRepository $studyAssignmentRepository,
        private TaskRepository $taskRepository,
    ) {}

    public function getUsersWithActivity(): array
    {
        $users = $this->userRepository->findAll();
        $userIds = array_map(fn(User $u) => $u->getId(), $users);

        $recentLogins = $this->loginHistoryRepository->findRecentByUserIds($userIds, 5);
        $studyCounts = $this->studyAssignmentRepository->countActiveByUserIds($userIds);
        $taskCounts = $this->taskRepository->countPendingByUserIds($userIds);

        $result = [];
        foreach ($users as $user) {
            $id = $user->getId();

            $result[] = [
                'id' => $id,
                'name' => $user->getFullName(),
                'email' => $user->getEmail(),
                'recentLogins' => array_map(
                    fn($l) => $l->getLoginAt()->format('Y-m-d H:i'),
                    $recentLogins[$id] ?? []
                ),
                'activeStudies' => $studyCounts[$id] ?? 0,
                'pendingTasks' => $taskCounts[$id] ?? 0,
            ];
        }

        return $result;
    }
}
```

```php
<?php
// LoginHistoryRepository.php
public function findRecentByUserIds(array $userIds, int $limit): array
{
    $qb = $this->createQueryBuilder('l')
        ->where('l.user IN (:userIds)')
        ->setParameter('userIds', $userIds)
        ->orderBy('l.loginAt', 'DESC');

    $results = $qb->getQuery()->getResult();

    $grouped = [];
    foreach ($results as $login) {
        $uid = $login->getUser()->getId();

        if (!isset($grouped[$uid])) {
            $grouped[$uid] = [];
        }

        if (count($grouped[$uid]) < $limit) {
            $grouped[$uid][] = $login;
        }
    }

    return $grouped;
}
```

### Result

- This reduces the query count from **301 to 4**.
- 1 query loads users.
- 3 batch queries load related data.
- The number of queries no longer grows with the user count.
- This is also a better place to add pagination later if the endpoint can return a large number of users.

---

## Sample B: React Component Issues

### What is wrong

- There is no meaningful error handling on the fetch calls.
  - If a request fails, the component does not have a reliable recovery path.
  - If a response is non-200, `res.json()` may still be called and fail.
  - The current approach assumes success too early.

- The component can fail on initial render.
  - `user` starts as `null`.
  - The JSX accesses `user.name` before the fetch completes.
  - That can throw a runtime error immediately.

- The loading state is incomplete.
  - `loading` is declared, but the issue description indicates it is not actually being managed correctly.
  - That leads to unclear UI behavior while requests are in flight.

- `userId` is missing from the `useEffect` dependency array.
  - If the prop changes, the effect will not run again.
  - The component can show stale data for the wrong user.

- The component directly manipulates the DOM.
  - `document.getElementById(...).classList.add('completed')` bypasses React state.
  - That is fragile and easy to break on re-render.
  - React should control UI state through props and state, not manual DOM updates.

- The task update flow is incomplete.
  - The mutation sends a PUT request.
  - It does not properly reconcile the result back into component state.
  - The visible update relies on DOM manipulation instead of state.
  - That means the UI can drift from the actual React state.

- TypeScript is not being used effectively.
  - The component accepts `{ userId }` without typing.
  - State is left untyped as `null` or `[]`.
  - That reduces the value of using `.tsx`.

- The parallel fetches are not coordinated well enough from a UI state perspective.
  - Running them in parallel is fine.
  - The issue is that loading and error handling are not managed as one coherent flow.
  - That can leave the UI in a partially loaded state with unclear behavior.

### Improved approach

- Add explicit TypeScript interfaces for props and state data.
- Use a real loading state.
- Use a real error state.
- Check `res.ok` before parsing JSON.
- Re-run the effect when `userId` changes.
- Stop manipulating the DOM directly.
- Update the React state after successful mutations.
- Keep the rendered output fully state-driven.

```tsx
interface UserDashboardProps {
  userId: number;
}

interface DashboardUser {
  id: number;
  name: string;
  email: string;
}

interface Study {
  id: number;
  name: string;
}

interface Task {
  id: number;
  title: string;
  status: string;
}

function UserDashboard({ userId }: UserDashboardProps) {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [studies, setStudies] = useState<Study[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError(null);

      try {
        const [userRes, studiesRes, tasksRes] = await Promise.all([
          fetch(`/api/users/${userId}`),
          fetch(`/api/users/${userId}/studies`),
          fetch(`/api/users/${userId}/tasks`),
        ]);

        if (!userRes.ok || !studiesRes.ok || !tasksRes.ok) {
          throw new Error("Failed to load dashboard data");
        }

        const [userData, studiesData, tasksData] = await Promise.all([
          userRes.json(),
          studiesRes.json(),
          tasksRes.json(),
        ]);

        if (!cancelled) {
          setUser(userData);
          setStudies(studiesData);
          setTasks(tasksData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "An error occurred");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const updateTaskStatus = useCallback(
    async (taskId: number, status: string) => {
      try {
        const res = await fetch(`/api/tasks/${taskId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });

        if (!res.ok) {
          throw new Error("Failed to update task");
        }

        setTasks((prev) =>
          prev.map((task) => (task.id === taskId ? { ...task, status } : task)),
        );
      } catch {
        setError("Failed to update task status");
      }
    },
    [],
  );

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!user) return <div>User not found</div>;

  return (
    <div>
      <h1>{user.name}</h1>

      {studies.map((study) => (
        <div key={study.id}>{study.name}</div>
      ))}

      {tasks.map((task) => (
        <div
          key={task.id}
          className={task.status === "done" ? "completed" : ""}
        >
          {task.title}
          <button onClick={() => updateTaskStatus(task.id, "done")}>
            Complete
          </button>
        </div>
      ))}
    </div>
  );
}
```

### Key fixes

- Added explicit prop and data typing.
- Prevented the initial null access issue.
- Added real loading and error handling.
- Added response status validation before JSON parsing.
- Included `userId` in the effect dependency array.
- Removed direct DOM manipulation.
- Updated task state after a successful mutation.
- Kept the UI driven by React state instead of manual DOM changes.

---

## Sample C: Service Layer Anti-patterns

### What is wrong

- `createUser` is handling too many separate concerns.
  - It creates and persists a user.
  - It sends an email.
  - It writes a log file.
  - It calls an external CRM API.

- That is a **Single Responsibility Principle** problem.
  - A single method should not own persistence, messaging, logging, and third-party integration behavior at the same time.

- It is also an **Open/Closed Principle** issue.
  - If a new side effect is needed later, such as a Slack notification or analytics event, this method must be modified again.
  - The method keeps growing as responsibilities increase.

- It is also a **Dependency Inversion Principle** issue.
  - The code instantiates concrete implementations directly.
  - Examples include `Swift_Mailer`, `Swift_SmtpTransport`, raw `curl_*` calls, and `file_put_contents`.
  - That tightly couples the method to infrastructure details.
  - It also makes testing more difficult because the behavior is not abstracted behind injected dependencies.

### What happens if the CRM API is slow or unavailable

- The `curl_exec` call is synchronous and blocking.
- There is no configured timeout in the version described.
- If the CRM is slow, the whole request waits on that external dependency.
- If the CRM is down, the request may hang until the default curl timeout is reached.
- The code does not properly handle the failure path.
- That means the user may already be persisted locally while the CRM sync fails.
- The result is inconsistent state between the local system and the CRM.
- There is also no retry mechanism in the current design.
- If this runs during user registration, the end user is waiting on a third-party API call that is not required to complete the main business action.

### Why it matters

- The request path becomes slower than necessary.
- Reliability of the endpoint is now tied to an external service.
- Failures become harder to observe and recover from.
- The method becomes harder to test because it mixes business logic with infrastructure behavior.
- Future changes become riskier because many responsibilities are concentrated in one place.

### Better approach

- Keep `createUser()` focused on the core business operation.
- Persist the user.
- Dispatch an event after the user is created.
- Move side effects into dedicated listeners or async handlers.
- Use injected framework services instead of raw infrastructure calls.
- For operations like email sending and CRM sync, use a queue when production reliability matters.

```php
<?php
// UserService.php
class UserService
{
    public function __construct(
        private EntityManagerInterface $em,
        private EventDispatcherInterface $dispatcher,
    ) {}

    public function createUser(array $data): User
    {
        $user = new User();
        $user->setEmail($data['email']);
        $user->setFirstName($data['firstName']);
        $user->setLastName($data['lastName']);
        $user->setRole($data['role']);
        $user->setStatus('pending');

        $this->em->persist($user);
        $this->em->flush();

        $this->dispatcher->dispatch(new UserCreatedEvent($user));

        return $user;
    }
}
```

```php
<?php
// Event and listeners
class UserCreatedEvent
{
    public function __construct(public readonly User $user) {}
}

#[AsEventListener(event: UserCreatedEvent::class)]
class SendWelcomeEmailListener
{
    public function __construct(private MailerInterface $mailer) {}

    public function __invoke(UserCreatedEvent $event): void
    {
        $email = (new Email())
            ->from('noreply@scout.com')
            ->to($event->user->getEmail())
            ->subject('Welcome!')
            ->text("Welcome {$event->user->getFirstName()}!");

        $this->mailer->send($email);
    }
}

#[AsEventListener(event: UserCreatedEvent::class)]
class SyncCrmListener
{
    public function __construct(private HttpClientInterface $httpClient) {}

    public function __invoke(UserCreatedEvent $event): void
    {
        $this->httpClient->request('POST', 'https://crm.example.com/api/contacts', [
            'json' => [
                'email' => $event->user->getEmail(),
                'name' => $event->user->getFullName(),
            ],
            'timeout' => 5,
        ]);
    }
}
```

### Better production option

- Dispatch email and CRM sync work to Symfony Messenger instead of handling them inline.
- That keeps the user creation request fast.
- It also separates the main transaction from non-critical side effects.
- Workers can process those jobs independently.
- Failed jobs can be retried.
- Operational visibility is better.

```php
// In UserService
$this->messageBus->dispatch(new SendWelcomeEmailMessage($user->getId()));
$this->messageBus->dispatch(new SyncCrmMessage($user->getId()));
```

### Why this is better

- User creation stays focused on persistence.
- Side effects are separated into their own units of work.
- External API problems do not directly block the request.
- Retry behavior becomes possible.
- Testing becomes easier because dependencies are injected and responsibilities are separated.
- Logging can be handled through `LoggerInterface` rather than raw file writes.
