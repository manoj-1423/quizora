type QuestionSeed = readonly [string, readonly [string, string, string, string], number, string]

const questions = (prefix: string, rows: readonly QuestionSeed[]) => rows.map(([questionText, choices, correctIndex, explanation], order) => {
  const rotation = order % choices.length
  const arrangedChoices = choices.map((_, index) => choices[(index + rotation) % choices.length])
  const arrangedCorrectIndex = (correctIndex - rotation + choices.length) % choices.length
  return {
    questionId: `${prefix}-${order + 1}`,
    questionText,
    options: arrangedChoices.map((text, index) => ({ optionId: String.fromCharCode(97 + index), text })),
    correctOptionId: String.fromCharCode(97 + arrangedCorrectIndex),
    explanation,
    points: 10,
    order,
  }
})

export const categories = [
  { name: 'Programming', slug: 'programming', description: 'Languages, logic, and the craft of building software.', icon: 'code' },
  { name: 'Cybersecurity', slug: 'cybersecurity', description: 'Explore the principles behind safer digital systems.', icon: 'shield' },
  { name: 'Science', slug: 'science', description: 'Big ideas from the natural and physical sciences.', icon: 'atom' },
  { name: 'General Knowledge', slug: 'general-knowledge', description: 'A little bit of everything worth knowing.', icon: 'globe' },
  { name: 'Web Development', slug: 'web-development', description: 'Create accessible, responsive experiences for the web.', icon: 'globe' },
  { name: 'Mathematics', slug: 'mathematics', description: 'Patterns, numbers, and practical problem solving.', icon: 'sparkles' },
  { name: 'Cloud Computing', slug: 'cloud-computing', description: 'Design resilient systems across modern cloud platforms.', icon: 'layers' },
  { name: 'Database Management', slug: 'database-management', description: 'Query, model, and protect the data behind applications.', icon: 'database' },
]

export const quizzes = [
  {
    category: 'programming', title: 'JavaScript: The Essentials', description: 'Get comfortable with the everyday building blocks of JavaScript.', difficulty: 'Easy', durationInMinutes: 5,
    questions: questions('js', [
      ['Which keyword declares a block-scoped variable that can be reassigned?', ['const', 'let', 'static', 'define'], 1, 'let declares a block-scoped variable that may be reassigned.'],
      ['What does Array.prototype.map() return?', ['A new transformed array', 'The original array', 'A number', 'A boolean'], 0, 'map creates a new array from each callback result.'],
      ['Which value represents an intentional absence of a value?', ['0', 'false', 'null', 'NaN'], 2, 'null is used to represent an intentional absence of a value.'],
    ]),
  },
  {
    category: 'cybersecurity', title: 'Security Fundamentals', description: 'Practice the habits and concepts that keep accounts and systems safer.', difficulty: 'Medium', durationInMinutes: 10,
    questions: questions('sec', [
      ['What is the main purpose of multi-factor authentication?', ['Shorten passwords', 'Add an independent verification factor', 'Encrypt the browser', 'Hide a username'], 1, 'MFA requires a second, independent proof of identity.'],
      ['Which protocol protects web traffic in transit?', ['FTP', 'HTTP', 'HTTPS', 'DNS'], 2, 'HTTPS uses TLS to protect data exchanged with a website.'],
      ['What should you do with an unexpected attachment?', ['Open it in a preview', 'Verify the sender first', 'Forward it to friends', 'Disable antivirus'], 1, 'Verify the sender and context before opening unexpected files.'],
      ['Why use a unique password for every account?', ['It is easier to remember', 'A leak is limited to one account', 'It prevents all phishing', 'It speeds up sign-in'], 1, 'Unique passwords prevent a breach on one service from unlocking others.'],
      ['What does the principle of least privilege mean?', ['Give everyone admin access', 'Grant only the access needed', 'Share one account', 'Disable access logs'], 1, 'Users and services should receive only the permissions required for their tasks.'],
      ['Which is a common sign of a phishing message?', ['A familiar bookmark', 'Urgent requests for credentials', 'A saved contact', 'A calendar reminder'], 1, 'Urgency and requests for sensitive information are common phishing tactics.'],
      ['What does a software security patch usually do?', ['Adds a new password', 'Fixes known vulnerabilities', 'Deletes backups', 'Changes a domain name'], 1, 'Security patches address known flaws in software.'],
      ['Where should an application store a password?', ['As readable text', 'In a reversible encoding', 'As a salted password hash', 'In a browser cookie'], 2, 'Passwords should be stored as salted hashes using a password hashing algorithm.'],
      ['What is the safest action on public Wi-Fi?', ['Use sensitive sites over HTTPS', 'Turn off device updates', 'Reuse a shared password', 'Ignore certificate warnings'], 0, 'HTTPS protects the connection to the site even when the network is untrusted.'],
      ['What is a backup primarily useful for?', ['Blocking spam', 'Recovering data after loss', 'Hiding account names', 'Increasing bandwidth'], 1, 'A separate backup helps restore data after accidental deletion or an incident.'],
    ]),
  },
  {
    category: 'science', title: 'Curious About Space', description: 'A quick, clear-eyed tour through our solar system and beyond.', difficulty: 'Easy', durationInMinutes: 5,
    questions: questions('space', [
      ['Which planet has the most prominent ring system?', ['Mars', 'Saturn', 'Venus', 'Mercury'], 1, 'Saturn is known for its extensive and bright ring system.'],
      ['What is the closest star to Earth?', ['Sirius', 'Proxima Centauri', 'The Sun', 'Vega'], 2, 'The Sun is the star closest to Earth.'],
      ['Which planet is often called the Red Planet?', ['Jupiter', 'Mars', 'Neptune', 'Uranus'], 1, 'Iron-rich dust gives Mars its familiar reddish appearance.'],
    ]),
  },
  {
    category: 'general-knowledge', title: 'The Curious World', description: 'Three quick questions about geography, culture, and our shared world.', difficulty: 'Easy', durationInMinutes: 5,
    questions: questions('world', [
      ['Which is the largest ocean on Earth?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3, 'The Pacific is the largest and deepest ocean.'],
      ['Which city is the capital of Japan?', ['Kyoto', 'Tokyo', 'Osaka', 'Sapporo'], 1, 'Tokyo is the capital of Japan.'],
      ['How many sides does a hexagon have?', ['Five', 'Six', 'Seven', 'Eight'], 1, 'A hexagon is a polygon with six sides.'],
    ]),
  },
  {
    category: 'web-development', title: 'Building Modern Websites', description: 'Explore HTML, CSS, accessibility, and the details behind great websites.', difficulty: 'Hard', durationInMinutes: 15,
    questions: questions('web', [
      ['Which HTML element should contain the primary page content?', ['<main>', '<aside>', '<footer>', '<small>'], 0, 'The main element identifies the dominant content of a document.'],
      ['What does a CSS media query commonly respond to?', ['The browser viewport or device features', 'The page title', 'The network password', 'The server process ID'], 0, 'Media queries apply styles based on viewport and device characteristics.'],
      ['Which attribute provides alternative text for an informative image?', ['title', 'alt', 'role', 'name'], 1, 'The alt attribute gives assistive technology a text alternative for an image.'],
      ['What does the defer attribute do on a classic script?', ['Runs it before parsing starts', 'Waits until HTML parsing finishes', 'Downloads it only on hover', 'Converts it to CSS'], 1, 'A deferred script executes after parsing and preserves document order.'],
      ['Which CSS layout is designed for one-dimensional rows or columns?', ['Flexbox', 'Float', 'Table layout', 'Position fixed'], 0, 'Flexbox is a one-dimensional layout system.'],
      ['Why use a semantic button element for an action?', ['It provides native keyboard and accessibility behavior', 'It loads images faster', 'It prevents all CSS', 'It automatically saves data'], 0, 'Buttons provide expected focus, keyboard, and activation behavior.'],
      ['What is a common purpose of the viewport meta tag?', ['Set responsive viewport dimensions', 'Load a custom font', 'Enable server rendering', 'Encrypt page content'], 0, 'The viewport meta tag helps mobile browsers size the layout to the device width.'],
      ['Which HTTP status indicates a successful resource response?', ['301', '403', '200', '500'], 2, 'HTTP 200 indicates that the request succeeded.'],
      ['What does CSS specificity help determine?', ['Which competing style declaration applies', 'How much memory a page uses', 'The HTML parsing order', 'The server port'], 0, 'Specificity is part of the cascade used to resolve competing declarations.'],
      ['Which practice helps prevent layout shifts as images load?', ['Set image dimensions or aspect ratio', 'Remove all alt text', 'Use larger headings', 'Delay CSS until interaction'], 0, 'Reserving image space prevents content from moving as media loads.'],
      ['What does CORS control?', ['Which origins may access a resource cross-origin', 'How passwords are hashed', 'How CSS is minified', 'How DNS records expire'], 0, 'CORS is a browser-enforced mechanism for cross-origin requests.'],
      ['Which browser API observes an element entering or leaving a viewport?', ['IntersectionObserver', 'MutationObserver', 'FileReader', 'WebSocket'], 0, 'IntersectionObserver asynchronously reports visibility changes.'],
      ['What is the purpose of a Content Security Policy?', ['Restrict allowed content sources', 'Compress database indexes', 'Set the page language', 'Create user accounts'], 0, 'CSP helps control which sources may provide scripts, styles, and other resources.'],
      ['Which design approach starts with small screens and adds larger layouts?', ['Mobile-first responsive design', 'Fixed-width design', 'Server-first rendering', 'Progressive image loading'], 0, 'Mobile-first design establishes the small-screen experience before adding larger breakpoints.'],
      ['What should a visible keyboard focus indicator communicate?', ['Which control currently has keyboard focus', 'Which page is cached', 'The server response time', 'The selected font'], 0, 'A clear focus indicator makes keyboard navigation understandable.'],
    ]),
  },
  {
    category: 'mathematics', title: 'Patterns & Number Sense', description: 'Build confidence with percentages, ratios, averages, and number patterns.', difficulty: 'Medium', durationInMinutes: 10,
    questions: questions('math', [
      ['What is 15% of 200?', ['15', '20', '30', '45'], 2, '0.15 multiplied by 200 is 30.'],
      ['What is the mean of 4, 8, and 12?', ['6', '8', '10', '12'], 1, 'The sum is 24, divided by 3 gives 8.'],
      ['Simplify the ratio 12:18.', ['2:3', '3:4', '4:5', '6:8'], 0, 'Divide both terms by their greatest common divisor, 6.'],
      ['What is the next number in 3, 6, 12, 24?', ['30', '36', '48', '60'], 2, 'Each term doubles, so the next number is 48.'],
      ['Solve: 5x = 45.', ['5', '8', '9', '40'], 2, 'Divide both sides by 5 to get x = 9.'],
      ['A $80 item is discounted by 25%. What is the sale price?', ['$20', '$55', '$60', '$75'], 2, 'A 25% discount is $20, leaving a price of $60.'],
      ['What is the area of a rectangle 7 units by 4 units?', ['11', '22', '28', '49'], 2, 'Area is length multiplied by width: 7 times 4.'],
      ['Which fraction is equivalent to 0.75?', ['1/4', '1/2', '3/4', '4/5'], 2, '0.75 is 75/100, which simplifies to 3/4.'],
      ['A fair six-sided die is rolled. What is the probability of an even result?', ['1/6', '1/3', '1/2', '2/3'], 2, 'Three of the six outcomes are even.'],
      ['What is the median of 2, 5, 9, 11, 20?', ['5', '9', '11', '20'], 1, 'The middle value of the ordered list is 9.'],
    ]),
  },
  {
    category: 'cloud-computing', title: 'Cloud Systems & Resilience', description: 'Think through availability, scaling, storage, and dependable cloud design.', difficulty: 'Medium', durationInMinutes: 10,
    questions: questions('cloud', [
      ['What does horizontal scaling add?', ['More instances', 'A faster keyboard', 'A larger source file', 'A new DNS suffix'], 0, 'Horizontal scaling adds more machines or service instances.'],
      ['What does high availability aim to improve?', ['Service uptime', 'Source code length', 'Image quality', 'Password reuse'], 0, 'High availability reduces service interruption.'],
      ['What is an availability zone?', ['An isolated location within a cloud region', 'A user permission', 'A type of database query', 'An encryption key'], 0, 'Zones provide separate failure domains within a region.'],
      ['Which storage is typically best for unstructured media files?', ['Object storage', 'CPU cache', 'Environment variables', 'A DNS zone'], 0, 'Object storage is designed for durable storage of files and blobs.'],
      ['What is an autoscaling policy used for?', ['Adjust capacity as demand changes', 'Rotate a domain name', 'Rewrite database schemas', 'Encrypt a source map'], 0, 'Autoscaling changes capacity in response to configured signals.'],
      ['Why use infrastructure as code?', ['Repeatably define and provision infrastructure', 'Avoid version control', 'Replace application tests', 'Hide public endpoints'], 0, 'Infrastructure as code makes environment changes reviewable and repeatable.'],
      ['What does a load balancer do?', ['Distributes requests among targets', 'Stores source code', 'Creates user passwords', 'Compiles a database'], 0, 'A load balancer distributes incoming traffic across available targets.'],
      ['What is a cloud region?', ['A geographic area containing cloud facilities', 'A local browser cache', 'A programming language', 'A file permission'], 0, 'Regions are separate geographic locations offered by a cloud provider.'],
      ['Why monitor a service with health checks?', ['Detect unhealthy instances', 'Increase password length', 'Change CSS variables', 'Compress HTML'], 0, 'Health checks help identify instances that should not receive traffic.'],
      ['What does the shared responsibility model describe?', ['Security duties split between provider and customer', 'Two copies of each invoice', 'A shared login for all staff', 'Automatic code ownership'], 0, 'Cloud security responsibilities are divided between provider and customer.'],
    ]),
  },
  {
    category: 'database-management', title: 'Data Modeling & SQL', description: 'Go deeper on relational design, query behavior, indexes, and consistency.', difficulty: 'Hard', durationInMinutes: 15,
    questions: questions('data', [
      ['What does a primary key guarantee?', ['A unique row identifier', 'A sorted table', 'An encrypted column', 'A cached query plan'], 0, 'A primary key uniquely identifies each row.'],
      ['What is a foreign key used for?', ['Reference a row in another table', 'Encrypt a whole database', 'Sort query results', 'Compress a backup'], 0, 'A foreign key represents a relationship to a referenced row.'],
      ['What does a database index generally trade for faster reads?', ['Storage and write overhead', 'Network encryption', 'Schema flexibility only', 'Query correctness'], 0, 'Indexes consume storage and may add overhead to writes.'],
      ['What does a LEFT JOIN preserve from its left input?', ['All left-side rows', 'Only matching right rows', 'Only duplicate rows', 'No null values'], 0, 'A left join keeps every row from its left table.'],
      ['What is the purpose of normalization?', ['Reduce redundancy and update anomalies', 'Make every query use a scan', 'Remove all relationships', 'Store every value as text'], 0, 'Normalization organizes data to reduce duplication and anomalies.'],
      ['What does ACID atomicity mean?', ['A transaction fully happens or does not happen', 'Every query is indexed', 'Data is always public', 'Tables have identical schemas'], 0, 'Atomicity ensures a transaction is treated as one indivisible unit.'],
      ['When is a composite index most useful?', ['Queries filtering on its leading fields', 'Every query regardless of fields', 'Only when a table is empty', 'Only for text columns'], 0, 'The leading fields of a composite index determine many of its useful query patterns.'],
      ['What does GROUP BY do?', ['Collects rows into groups for aggregation', 'Sorts all rows alphabetically', 'Deletes duplicate tables', 'Creates a foreign key'], 0, 'GROUP BY forms groups that aggregate functions can summarize.'],
      ['What is a dirty read?', ['Reading uncommitted changes', 'Reading a backup file', 'Using a stale CSS file', 'Reading a primary key'], 0, 'A dirty read observes data from a transaction that has not committed.'],
      ['Why use a transaction for related updates?', ['Keep the changes consistent as a unit', 'Avoid all indexes', 'Make columns nullable', 'Remove query parameters'], 0, 'Transactions help ensure related changes commit together or roll back together.'],
      ['What does a unique constraint prevent?', ['Duplicate values in constrained columns', 'All null values in every table', 'Slow queries', 'Uncommitted transactions'], 0, 'A unique constraint rejects duplicate key values.'],
      ['What is an execution plan useful for?', ['Understanding how a query will be executed', 'Generating seed passwords', 'Changing table ownership', 'Encrypting network traffic'], 0, 'Execution plans reveal operations such as scans, joins, and index use.'],
      ['What does the HAVING clause filter?', ['Groups after aggregation', 'Rows before grouping only', 'Database users', 'Index pages'], 0, 'HAVING applies conditions to grouped results.'],
      ['What is a common risk of an unbounded document array?', ['Document growth and expensive updates', 'Automatic normalization', 'Guaranteed fast lookups', 'Reduced write volume'], 0, 'Unbounded arrays can cause documents to grow and become costly to update.'],
      ['What does optimistic concurrency control detect?', ['Conflicting updates using a version check', 'Missing CSS assets', 'Invalid DNS records', 'Duplicate query plans'], 0, 'Version checks can detect when another writer changed the record first.'],
    ]),
  },
  {
    category: 'programming', title: 'Python Coding Basics', description: 'Practice Python variables, functions, strings, and everyday list operations.', difficulty: 'Easy', durationInMinutes: 5,
    questions: questions('py-easy', [
      ['Which keyword starts a function definition in Python?', ['function', 'def', 'fun', 'define'], 1, 'Python function definitions begin with the def keyword.'],
      ['What does len([3, 5, 8]) return?', ['2', '3', '5', '8'], 1, 'len returns the number of items in the list, which is 3.'],
      ['Which list method adds an item to the end of a list?', ['push()', 'append()', 'insertEnd()', 'addLast()'], 1, 'append adds one item to the end of a Python list.'],
      ['Which value is the Boolean value for false in Python?', ['FALSE', 'False', 'false', 'None'], 1, 'Python uses the capitalized Boolean literals True and False.'],
      ['What does the expression "quiz".upper() return?', ['"QUIZ"', '"Quiz"', '"quiz"', 'An error'], 0, 'upper returns a new string with its letters converted to uppercase.'],
    ]),
  },
  {
    category: 'programming', title: 'JavaScript Functions & Arrays', description: 'Build fluency with JavaScript functions, arrays, and common operators.', difficulty: 'Easy', durationInMinutes: 5,
    questions: questions('js-easy', [
      ['Which declaration cannot be reassigned after initialization?', ['let', 'var', 'const', 'function'], 2, 'A const binding cannot be reassigned, though referenced objects can still be mutated.'],
      ['What does [4, 7, 9].length evaluate to?', ['2', '3', '7', '9'], 1, 'The length property is the number of elements in the array: 3.'],
      ['What does Array.prototype.filter() return?', ['The first matching item', 'A new array of matching items', 'A Boolean', 'The original array only'], 1, 'filter creates a new array containing items whose callback returns true.'],
      ['Which is a valid arrow function that doubles x?', ['x => x * 2', 'x -> x * 2', 'function => x * 2', 'x := x * 2'], 0, 'The arrow token => introduces an arrow function.'],
      ['What is typeof "hello" in JavaScript?', ['text', 'String', 'string', 'object'], 2, 'typeof returns the string "string" for a string primitive.'],
    ]),
  },
  {
    category: 'programming', title: 'Python Collections & Comprehensions', description: 'Work with dictionaries, sets, tuples, and concise Python iteration.', difficulty: 'Medium', durationInMinutes: 10,
    questions: questions('py-medium', [
      ['How do you access the value stored under key "name" in a dictionary called user?', ['user.name', 'user["name"]', 'user("name")', 'user->name'], 1, 'Square brackets with a key retrieve a dictionary value.'],
      ['What does [n * n for n in [1, 2, 3]] produce?', ['[1, 4, 9]', '[1, 2, 3]', '[2, 4, 6]', '[1, 8, 27]'], 0, 'The comprehension squares each item, producing [1, 4, 9].'],
      ['Which built-in collection is immutable and ordered?', ['list', 'set', 'tuple', 'dict'], 2, 'Tuples are ordered sequences that cannot be changed after creation.'],
      ['What is the main property of a Python set?', ['It preserves duplicate values', 'It stores unique values', 'It only stores strings', 'It sorts values automatically'], 1, 'A set contains unique values; adding a duplicate does not add another element.'],
      ['What does enumerate(["a", "b"]) provide while iterating?', ['Each item and its index', 'Only the last item', 'Sorted items', 'A dictionary of counts'], 0, 'enumerate yields index-item pairs for an iterable.'],
    ]),
  },
  {
    category: 'programming', title: 'JavaScript Objects & Asynchronous Code', description: 'Practice object syntax, promises, array methods, and async functions.', difficulty: 'Medium', durationInMinutes: 10,
    questions: questions('js-medium', [
      ['What does an async function return?', ['Always a Promise', 'Always an array', 'A callback function', 'Only a number'], 0, 'An async function always returns a Promise, wrapping its return value if needed.'],
      ['What does const { name } = user do?', ['Deletes name from user', 'Reads the name property into a variable', 'Renames the user object', 'Creates a class'], 1, 'Object destructuring assigns the name property to a local variable named name.'],
      ['What kind of copy does { ...source } create for a plain object?', ['A deep recursive copy', 'A shallow copy', 'A frozen object', 'A reference with no new object'], 1, 'Object spread creates a shallow copy; nested objects remain shared references.'],
      ['What does the nullish coalescing operator ?? do?', ['Uses the right side when the left is null or undefined', 'Always converts a value to Boolean', 'Concatenates two strings', 'Catches a rejected Promise'], 0, '?? falls back only when the left operand is null or undefined.'],
      ['Which array method returns the first item matching a condition?', ['map()', 'filter()', 'find()', 'reduce()'], 2, 'find returns the first matching item, or undefined if none matches.'],
    ]),
  },
  {
    category: 'programming', title: 'Algorithms & Data Structures', description: 'Apply search, traversal, and data-structure fundamentals to coding problems.', difficulty: 'Hard', durationInMinutes: 15,
    questions: questions('algo-hard', [
      ['What is the time complexity of binary search on a sorted array?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1, 'Binary search halves the remaining search range each step, giving O(log n) time.'],
      ['Which data structure is commonly used for breadth-first search?', ['Stack', 'Queue', 'Heap', 'Hash set only'], 1, 'A queue processes breadth-first search nodes in first-in, first-out order.'],
      ['What is the average lookup time for a well-distributed hash table?', ['O(log n)', 'O(n)', 'O(1)', 'O(n log n)'], 2, 'Hash tables provide average constant-time lookup under typical assumptions.'],
      ["Which condition is required for Dijkstra's algorithm to guarantee shortest paths?", ['All edge weights are non-negative', 'The graph must be a tree', 'Every node has degree two', 'All edges have equal weights'], 0, "Dijkstra's algorithm relies on non-negative edge weights."],
      ['Which technique is especially useful when subproblems overlap?', ['Dynamic programming', 'Linear scan only', 'Random shuffling', 'Binary encoding'], 0, 'Dynamic programming stores subproblem results to avoid repeating work.'],
    ]),
  },
  {
    category: 'programming', title: 'Advanced JavaScript & Runtime', description: 'Challenge yourself on closures, the event loop, prototypes, and runtime behavior.', difficulty: 'Hard', durationInMinutes: 15,
    questions: questions('js-hard', [
      ['What does a closure retain access to?', ['Its lexical environment', 'Only global variables', 'The browser history', 'The source file name'], 0, 'A closure retains access to variables from its lexical environment.'],
      ['After the current call stack finishes, which usually runs first: a resolved Promise callback or setTimeout(..., 0)?', ['The Promise callback', 'The timeout callback', 'They are guaranteed simultaneous', 'Neither callback runs'], 0, 'Promise reactions are microtasks and run before timer tasks after the current stack.'],
      ['What is the prototype chain used for?', ['Resolving inherited properties and methods', 'Converting strings to numbers', 'Scheduling network requests', 'Allocating array indexes'], 0, 'JavaScript looks up missing properties through an object’s prototype chain.'],
      ['What does Object.freeze(object) do to the object itself?', ['Prevents adding, removing, or changing its own properties', 'Deep-freezes every nested object', 'Serializes it to JSON', 'Copies it into a new object'], 0, 'Object.freeze is shallow and prevents changes to the object’s own properties.'],
      ['What is a common purpose of debouncing an input handler?', ['Wait for activity to pause before invoking it', 'Run it once for every keystroke no matter what', 'Move it to a worker thread', 'Make it execute synchronously'], 0, 'Debouncing delays an invocation until a quiet interval has passed.'],
    ]),
  },
].map((quiz) => ({ ...quiz, passingScore: 60, isPublished: true }))