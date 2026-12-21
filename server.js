const express = require("express");
const http = require("http");
const QRCode = require("qrcode");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const rooms = new Map();
const ROOM_CODE_PREFIX = "45";
const ROOM_CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function generateRoomCode() {
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += ROOM_CODE_ALPHABET[crypto.randomInt(ROOM_CODE_ALPHABET.length)];
  }
  return ROOM_CODE_PREFIX + suffix;
}

app.use(express.static("public", {
  maxAge: 0,
  setHeaders(res) {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
}));
app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("/demo", (_req, res) => res.sendFile(`${__dirname}/public/index.html`));
app.get("/demo-book", (_req, res) => res.sendFile(`${__dirname}/public/index.html`));

const QUESTIONS = [
  { text: "Who developed the Java programming language?", options: ["Dennis Ritchie", "James Gosling", "Bjarne Stroustrup", "Guido van Rossum"], correct: 1 },
  { text: "Which keyword is used to inherit a class in Java?", options: ["implements", "extends", "inherits", "super"], correct: 1 },
  { text: "Which of the following is not a primitive data type in Java?", options: ["int", "float", "String", "boolean"], correct: 2 },
  { text: "What is the default value of an instance variable of type int?", options: ["1", "null", "0", "-1"], correct: 2 },
  { text: "Which method is the entry point of a Java application?", options: ["start()", "main()", "run()", "execute()"], correct: 1 },
  { text: "Which keyword is used to create an object in Java?", options: ["class", "create", "new", "object"], correct: 2 },
  { text: "Which concept allows a class to have multiple methods with the same name but different parameters?", options: ["Inheritance", "Method Overloading", "Encapsulation", "Abstraction"], correct: 1 },
  { text: "Which keyword prevents a variable from being modified after initialization?", options: ["static", "final", "const", "private"], correct: 1 },
  { text: "Which of these supports multiple inheritance in Java?", options: ["Classes", "Constructors", "Interfaces", "Objects"], correct: 2 },
  { text: "What is the size of the int data type in Java?", options: ["2 bits", "8 bits", "16 bits", "32 bits"], correct: 3 },
  { text: "Which exception occurs when dividing an integer by zero?", options: ["NullPointerException", "ArithmeticException", "IOException", "ArrayIndexOutOfBoundsException"], correct: 1 },
  { text: "Which keyword is used to handle exceptions?", options: ["try", "catch", "finally", "All of the above"], correct: 3 },
  { text: "Which package is automatically imported in every Java program?", options: ["java.util", "java.io", "java.lang", "java.net"], correct: 2 },
  { text: "Which operator is used to compare two values for equality?", options: ["=", "==", "!=", "==="], correct: 1 },
  { text: "Which collection does not allow duplicate elements?", options: ["ArrayList", "LinkedList", "HashSet", "Vector"], correct: 2 },
  { text: "What is the output of int x = 5; System.out.println(x++);?", options: ["4", "5", "6", "Error"], correct: 1 },
  { text: "Which keyword refers to the current object in Java?", options: ["super", "this", "self", "current"], correct: 1 },
  { text: "Which of the following is used to achieve runtime polymorphism in Java?", options: ["Method Overloading", "Method Overriding", "Constructor Overloading", "Static Methods"], correct: 1 },
  { text: "Which class is the superclass of all Java classes?", options: ["String", "Main", "Object", "Class"], correct: 2 },
  { text: "What is the output of 10 % 3?", options: ["1", "2", "3", "0"], correct: 0 },
  { text: "Which keyword is used to define an abstract class in Java?", options: ["static", "abstract", "final", "interface"], correct: 1 },
  { text: "What is the output of a > b ? a : b when a = 10 and b = 20?", options: ["10", "20", "true", "false"], correct: 1 },
  { text: "Which constructor is automatically provided by Java if no constructor is declared?", options: ["Parameterized constructor", "Copy constructor", "Default constructor", "Static constructor"], correct: 2 },
  { text: "Which access modifier provides the widest visibility?", options: ["private", "protected", "default", "public"], correct: 3 },
  { text: "Which keyword is used to call the parent class constructor?", options: ["this", "super", "parent", "extends"], correct: 1 },
  { text: "Which of the following classes is immutable in Java?", options: ["StringBuilder", "ArrayList", "String", "HashMap"], correct: 2 },
  { text: "What is the output of \"Java\".length()?", options: ["3", "4", "5", "6"], correct: 1 },
  { text: "Which loop executes its body at least once?", options: ["for", "while", "do-while", "enhanced for"], correct: 2 },
  { text: "Which interface is used to sort objects based on their natural ordering?", options: ["Comparator", "Comparable", "Serializable", "Cloneable"], correct: 1 },
  { text: "Which keyword is used to implement an interface in Java?", options: ["extends", "inherits", "implements", "interface"], correct: 2 },
  { text: "What is the output of ++x when x = 7?", options: ["6", "7", "8", "9"], correct: 2 },
  { text: "Which class is commonly used for dynamically growing arrays in Java?", options: ["Array", "ArrayList", "String", "HashSet"], correct: 1 },
  { text: "Which method converts a string into an integer?", options: ["Integer.parseInt()", "Integer.toString()", "String.valueOf()", "Integer.convert()"], correct: 0 },
  { text: "Which keyword is used to declare a class-level variable shared by all objects?", options: ["final", "static", "private", "volatile"], correct: 1 },
  { text: "Which exception occurs when accessing an invalid array index?", options: ["IOException", "ArithmeticException", "ArrayIndexOutOfBoundsException", "ClassNotFoundException"], correct: 2 },
  { text: "What is the output of arr[2] for {10, 20, 30, 40}?", options: ["10", "20", "30", "40"], correct: 2 },
  { text: "Which method is called automatically when an object is created?", options: ["main()", "start()", "constructor", "finalize()"], correct: 2 },
  { text: "Which collection stores key-value pairs in Java?", options: ["HashSet", "ArrayList", "HashMap", "LinkedList"], correct: 2 },
  { text: "Which keyword is used to prevent a method from being overridden?", options: ["static", "final", "abstract", "transient"], correct: 1 },
  { text: "What is the output of 15 / 4 with integer operands?", options: ["3.75", "3", "4", "2"], correct: 1 },
  { text: "Which of the following is a checked exception in Java?", options: ["NullPointerException", "ArithmeticException", "IOException", "ArrayIndexOutOfBoundsException"], correct: 2 },
  { text: "Which keyword is used to create a constant-like variable in Java?", options: ["const", "final", "static", "fixed"], correct: 1 },
  { text: "What is the output of \"Programming\".charAt(0)?", options: ["P", "r", "g", "m"], correct: 0 },
  { text: "Which Java feature allows the same method call to behave differently depending on the object?", options: ["Encapsulation", "Runtime Polymorphism", "Compilation", "Data Hiding"], correct: 1 },
  { text: "Which keyword is used to explicitly throw an exception in Java?", options: ["throws", "catch", "throw", "try"], correct: 2 }
];

const HINTS = [
  "Think of the Java designer associated with the original Oak language.",
  "The keyword that connects a child class to a parent class has one 's'.",
  "Separate primitive types from reference types such as class objects.",
  "Instance fields receive a standard zero value when Java initializes them.",
  "Look for the method signature that JVM applications normally use.",
  "The keyword creates a new object from a class or array.",
  "This feature uses the same method name with a different signature.",
  "This keyword makes a variable's value non-reassignable.",
  "In Java, interfaces can be implemented by many classes, enabling a form of multiple inheritance.",
  "An int is one of Java's fixed-width 32-bit primitives.",
  "Integer division by zero throws a runtime arithmetic exception.",
  "Exception handling uses try, catch, and finally blocks.",
  "The package containing Object, String, and basic language classes is imported automatically.",
  "Use the operator made for equality, not assignment.",
  "A Set rejects duplicate values.",
  "Post-increment returns the old value and increments x afterward.",
  "The keyword for the current object is the same as the object-oriented pronoun.",
  "Runtime dispatch happens through inheritance and overriding.",
  "Find the root class from which every Java class ultimately derives.",
  "The remainder operator returns the remainder after division.",
  "An abstract class is declared with a keyword describing incompleteness.",
  "The ternary operator chooses the first value only when the condition is true.",
  "If no constructor is written, Java supplies a no-argument constructor.",
  "The least restrictive access modifier has no type restrictions.",
  "A keyword for accessing the immediate superclass constructor or members is needed.",
  "Immutable objects cannot change their internal value after creation.",
  "length() for a String returns a character count.",
  "A do-while loop checks its condition after executing once.",
  "Natural ordering is declared by implementing a method that can compare with this object.",
  "A class claims to provide the methods declared in an interface.",
  "Pre-increment adds one before the resulting value is read.",
  "Choose the resizable List implementation backed by an array.",
  "The Integer wrapper has a parsing method for decimal strings.",
  "A class member belongs to the class, not to a particular instance.",
  "Array indices are checked and start at zero.",
  "Index 2 is the third element.",
  "Object initialization automatically invokes a constructor.",
  "Maps associate unique keys with values.",
  "The keyword used for constants can also prevent method overriding.",
  "Integer division discards the fractional remainder.",
  "IOException is tied to input/output operations and must be handled or declared.",
  "The keyword final also works on variables.",
  "String character positions are zero-based.",
  "Dynamic dispatch lets a subclass implementation respond to a superclass reference.",
  "throw creates and launches an exception, while throws declares it."
];

const CONCEPTS = [
  "Java history — Java was created by James Gosling and the Green Team at Sun Microsystems.",
  "Inheritance — extends creates an IS-A relationship between a subclass and superclass.",
  "Primitive vs. reference types — String is a reference type, unlike int, float, and boolean.",
  "Default field values — instance fields receive defaults; local variables do not.",
  "Application entry point — main(String[] args) starts a standard Java application.",
  "Object creation — new allocates an object and invokes a constructor.",
  "Method overloading — methods may share a name when parameter lists differ.",
  "Final variables — final prevents reassignment after initialization.",
  "Interfaces — interfaces support abstraction and a form of multiple inheritance.",
  "Java int range — int is a 32-bit signed primitive from -2^31 to 2^31-1.",
  "Unchecked exceptions — ArithmeticException occurs for exceptional arithmetic operations.",
  "Exception handling — try encloses risky code, catch handles it, and finally runs afterward.",
  "java.lang package — core classes are available without an explicit import.",
  "Equality operators — == compares primitive values or reference identity; equals() compares objects.",
  "Collections — HashSet is a Set implementation that rejects duplicate elements.",
  "Increment operators — x++ uses then increments; ++x increments then uses.",
  "this reference — this identifies the current object and distinguishes fields from parameters.",
  "Runtime polymorphism — overriding plus dynamic dispatch selects subclass behavior at runtime.",
  "Object superclass — java.lang.Object is the common ancestor of Java classes.",
  "Modulo operator — % gives the remainder, such as 10 % 3 = 1.",
  "Abstraction — abstract classes may contain abstract methods and cannot usually be instantiated.",
  "Ternary operator — condition ? valueIfTrue : valueIfFalse provides compact branching.",
  "Constructors — Java generates a default no-argument constructor only when none is declared.",
  "Access control — public members are visible from any package.",
  "super keyword — super refers to the superclass constructor or members.",
  "Immutability — String objects cannot be modified after construction.",
  "String length — length() counts UTF-16 code units in a Java String.",
  "Loops — do-while executes once before evaluating the loop condition.",
  "Comparable — compareTo() defines a class's natural ordering.",
  "Interfaces — implements supplies method bodies for an interface contract.",
  "Prefix increment — ++x increments before the value is used.",
  "ArrayList — ArrayList provides a resizeable indexed List backed by an array.",
  "Integer parsing — Integer.parseInt() converts a numeric String to an int.",
  "Static members — static fields and methods belong to the class definition.",
  "Array bounds — Java arrays reject out-of-range indexes with a runtime exception.",
  "Array indexing — arr[2] accesses the third element of a zero-based array.",
  "Constructors — constructors initialize an object and run during object creation.",
  "HashMap — HashMap stores key-value pairs using key hashing.",
  "Final methods — final prevents overriding, while static hides rather than overrides.",
  "Integer division — dividing two int values produces a truncated int result.",
  "Checked exceptions — IOException is checked and must be caught or declared.",
  "Final and constants — final creates non-reassignable variables; static final names often represent constants.",
  "String charAt — charAt(index) returns the character at a zero-based position.",
  "Dynamic method dispatch — subclass method implementations are selected according to the runtime object.",
  "Throwing exceptions — throw raises an exception instance explicitly."
];

const cleanName = value => String(value || "").trim().replace(/\s+/g, " ").slice(0, 24);
const ICONS = ["star", "rocket", "fox", "panda", "lion", "dragon", "lightning", "game", "trophy", "diamond"];
const cleanIcon = value => ICONS.includes(String(value)) ? String(value) : "star";
const QUESTION_TIME_MS = 30000;
const LEVEL_SIZE = 15;
const publicQuestion = (q, index) => ({
  number: index % LEVEL_SIZE + 1,
  total: LEVEL_SIZE,
  level: Math.floor(index / LEVEL_SIZE) + 1,
  globalNumber: index + 1,
  globalTotal: QUESTIONS.length,
  text: q.text,
  options: q.options,
  hint: HINTS[index],
  concept: CONCEPTS[index]
});

function roomSnapshot(room) {
  return {
    code: room.code,
    capacity: room.capacity,
    participantCount: room.players.size,
    status: room.status,
    questionIndex: room.questionIndex,
    participants: [...room.players.values()].map(p => ({ id: p.id, name: p.name, icon: p.icon }))
  };
}

function rankings(room, questionOnly = false, level = null) {
  const levelStart = level ? (level - 1) * LEVEL_SIZE : 0;
  const levelEnd = level ? levelStart + LEVEL_SIZE : QUESTIONS.length;
  const levelIndexes = level
    ? Array.from({ length: LEVEL_SIZE }, (_, i) => levelStart + i)
    : [];

  const rows = [...room.players.values()].map(p => ({
    name: p.name,
    icon: p.icon,
    score: questionOnly && level
      ? levelIndexes.reduce((sum, i) => sum + (p.questionScores[i] || 0), 0)
      : (questionOnly ? p.questionScores.reduce((a, b) => a + b, 0) : p.score),
    correct: questionOnly && level
      ? levelIndexes.filter(i => p.questionScores[i] === 1).length
      : (questionOnly ? p.questionScores.filter(Boolean).length : p.score),
    elapsed: questionOnly && level
      ? levelIndexes.reduce((sum, i) => sum + (p.questionTimes[i] || 0), 0)
      : (questionOnly ? p.questionTimes.reduce((a, b) => a + (b ?? 0), 0) : p.totalTime),
    attempted: questionOnly && level
      ? levelIndexes.filter(i => Boolean(p.answers[i])).length
      : (questionOnly ? p.answers.filter(Boolean).length : p.answers.length),
    unattempted: questionOnly && level
      ? levelIndexes.filter(i => !p.answers[i]).length
      : 0,
    recentForm: questionOnly && level
      ? levelIndexes.slice(-5).map(i => {
          const answer = p.answers[i];
          if (!answer) return "N";
          return answer.choice === QUESTIONS[i].correct ? "W" : "L";
        })
      : []
  }));
  rows.sort((a, b) => b.score - a.score || a.elapsed - b.elapsed || a.name.localeCompare(b.name));
  return rows.map((r, i) => ({ rank: i + 1, ...r }));
}

function broadcastLobby(room) {
  io.to(room.code).emit("lobby-update", roomSnapshot(room));
}

function answerStats(room, questionIndex) {
  const players = [...room.players.values()];
  const playerStatus = p => ({ name: p.name, icon: p.icon, score: p.score });
  const correctPlayers = players.filter(p => p.answers[questionIndex]?.choice === QUESTIONS[questionIndex].correct).map(playerStatus);
  const wrongPlayers = players.filter(p => p.answers[questionIndex] && p.answers[questionIndex].choice !== QUESTIONS[questionIndex].correct).map(playerStatus);
  const unansweredPlayers = players.filter(p => !p.answers[questionIndex]).map(playerStatus);
  const correct = correctPlayers.length;
  const wrong = wrongPlayers.length;
  const unanswered = unansweredPlayers.length;
  const total = players.length || 1;
  const maxScore = Math.max(...players.map(p => p.score), 0);
  const categoryScore = group => Math.max(...group.map(p => p.score), 0);
  const scorePercent = score => maxScore ? Math.round(score / maxScore * 100) : 0;
  return {
    correct, wrong, unanswered, total,
    correctPercent: Math.round(correct / total * 100),
    wrongPercent: Math.round(wrong / total * 100),
    unansweredPercent: Math.round(unanswered / total * 100),
    correctPlayers, wrongPlayers, unansweredPlayers,
    maxScore,
    correctScore: categoryScore(correctPlayers),
    wrongScore: categoryScore(wrongPlayers),
    unansweredScore: categoryScore(unansweredPlayers),
    correctScorePercent: scorePercent(categoryScore(correctPlayers)),
    wrongScorePercent: scorePercent(categoryScore(wrongPlayers)),
    unansweredScorePercent: scorePercent(categoryScore(unansweredPlayers))
  };
}

function endQuestion(room) {
  if (room.status !== "question") return;
  clearTimeout(room.timer);
  const qIndex = room.questionIndex;
  const correctAnswer = QUESTIONS[qIndex].correct;
  for (const player of room.players.values()) {
    const answer = player.answers[qIndex];
    if (answer && answer.choice === correctAnswer && !answer.scored) {
      player.score += 1;
      player.questionScores[qIndex] = 1;
      answer.scored = true;
    } else {
      player.questionScores[qIndex] = 0;
    }
    player.questionTimes[qIndex] = answer ? answer.elapsed : QUESTION_TIME_MS;
  }

  const levelComplete = qIndex % LEVEL_SIZE === LEVEL_SIZE - 1;
  const final = qIndex === QUESTIONS.length - 1;

  if (!levelComplete && !final) {
    room.status = "question";
    room.questionIndex += 1;
    startQuestion(room);
    return;
  }

  room.status = "question-result";
  io.to(room.code).emit("question-result", {
    questionNumber: qIndex + 1,
    level: Math.floor(qIndex / LEVEL_SIZE) + 1,
    levelQuestion: qIndex % LEVEL_SIZE + 1,
    correctOption: correctAnswer,
    correctText: QUESTIONS[qIndex].options[correctAnswer],
    leaderboard: rankings(room, true, Math.floor(qIndex / LEVEL_SIZE) + 1),
    answerStats: answerStats(room, qIndex),
    hint: HINTS[qIndex],
    concept: CONCEPTS[qIndex],
    levelComplete,
    final
  });
  if (final) {
    room.status = "finished";
    setTimeout(() => {
      const leaderboard = rankings(room, false);
      io.to(room.code).emit("final-result", {
        leaderboard,
        participantCount: leaderboard.length
      });
    }, 1800);
  }
}

function startQuestion(room) {
  if (room.questionIndex >= QUESTIONS.length) return;
  room.status = "question";
  room.questionStartedAt = Date.now();
  io.to(room.code).emit("question-start", {
    question: publicQuestion(QUESTIONS[room.questionIndex], room.questionIndex),
    durationMs: QUESTION_TIME_MS,
    startedAt: room.questionStartedAt,
    participants: roomSnapshot(room).participants
  });
  room.timer = setTimeout(() => endQuestion(room), QUESTION_TIME_MS);
}

io.on("connection", socket => {
  socket.on("create-room", async ({ capacity }, callback) => {
    if (socket.data.role === "player") {
      return callback({ ok: false, message: "Participant mode cannot host a quiz." });
    }
    if (socket.data.role === "host") {
      return callback({ ok: false, message: "This connection is already hosting a quiz." });
    }
    const max = Math.max(1, Math.min(500, Number(capacity) || 30));
    let code;
    do { code = generateRoomCode(); } while (rooms.has(code));
    const room = {
      code, capacity: max, hostId: socket.id, players: new Map(),
      status: "lobby", questionIndex: 0, timer: null
    };
    rooms.set(code, room);
    socket.data.role = "host";
    socket.join(code);
    const base = process.env.PUBLIC_URL || `${socket.handshake.headers["x-forwarded-proto"] || "http"}://${socket.handshake.headers.host}`;
    const joinUrl = `${base}/?join=${code}`;
    try {
      const qr = await QRCode.toDataURL(joinUrl, { width: 280, margin: 2 });
      callback({ ok: true, code, joinUrl, qr, room: roomSnapshot(room) });
    } catch (e) {
      callback({ ok: false, message: "Could not create the QR code." });
    }
  });

  socket.on("join-room", ({ code, name, icon }, callback) => {
    if (socket.data.role === "host") {
      return callback({ ok: false, message: "Host accounts cannot join as participants." });
    }
    if (socket.data.role === "player") {
      return callback({ ok: false, message: "This connection has already joined a quiz." });
    }
    code = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    name = cleanName(name);
    const room = rooms.get(code);
    if (!room) return callback({ ok: false, message: "Room not found. Check the room code." });
    if (!name) return callback({ ok: false, message: "Please enter your name." });
    if (room.status !== "lobby") return callback({ ok: false, message: "This quiz has already started." });
    if (room.players.size >= room.capacity) return callback({ ok: false, message: "This room is full." });
    if ([...room.players.values()].some(p => p.name.toLowerCase() === name.toLowerCase()))
      return callback({ ok: false, message: "That name is already taken in this room." });
    room.players.set(socket.id, {
      id: socket.id, name, icon: cleanIcon(icon), score: 0, answers: [],
      questionScores: [], questionTimes: [], totalTime: 0
    });
    socket.join(code);
    socket.data.role = "player";
    socket.data.roomCode = code;
    callback({ ok: true, room: roomSnapshot(room) });
    broadcastLobby(room);
  });

  socket.on("host-start", ({ code }, callback) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room || room.hostId !== socket.id) return callback({ ok: false, message: "Host permission required." });
    if (room.players.size < 1) return callback({ ok: false, message: "At least one participant must join." });
    if (room.status !== "lobby") return callback({ ok: false, message: "Quiz has already started." });
    room.questionIndex = 0;
    startQuestion(room);
    callback({ ok: true });
  });

  socket.on("submit-answer", ({ choice }, callback) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.status !== "question") return callback({ ok: false, message: "This question is closed." });
    const player = room.players.get(socket.id);
    if (!player) return callback({ ok: false, message: "You are not in this room." });
    const index = room.questionIndex;
    if (player.answers[index]) return callback({ ok: false, message: "Your answer has already been submitted." });
    const selected = Number(choice);
    if (!Number.isInteger(selected) || selected < 0 || selected > 3) return callback({ ok: false, message: "Choose an answer." });
    const elapsed = Math.min(QUESTION_TIME_MS, Date.now() - room.questionStartedAt);
    player.answers[index] = { choice: selected, elapsed, scored: false };
    player.totalTime += elapsed;
    callback({ ok: true, message: "Answer submitted." });
    io.to(room.code).emit("answer-count", {
      answered: [...room.players.values()].filter(p => p.answers[index]).length,
      total: room.players.size,
      players: [...room.players.values()].map(p => ({
        name: p.name,
        icon: p.icon,
        answered: Boolean(p.answers[index]),
        correct: p.answers[index] ? p.answers[index].choice === QUESTIONS[index].correct : null
      }))
    });
    const everyoneAnswered = [...room.players.values()].every(p => p.answers[index]);
    if (everyoneAnswered) endQuestion(room);
  });

  socket.on("host-next", ({ code }, callback) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room || room.hostId !== socket.id) return callback({ ok: false, message: "Host permission required." });
    if (room.status !== "question-result" || room.questionIndex >= QUESTIONS.length - 1)
      return callback({ ok: false, message: "There is no next question." });
    room.questionIndex += 1;
    startQuestion(room);
    callback({ ok: true });
  });

  socket.on("disconnect", () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (room && room.players.has(socket.id)) {
      room.players.delete(socket.id);
      broadcastLobby(room);
    }
  });
});

server.listen(PORT, () => console.log(`Quiz Arena running on port ${PORT}`));
