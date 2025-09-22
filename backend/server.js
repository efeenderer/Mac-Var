const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');

const app = express();

const PORT = process.env.PORT || 8080;

const JWT_SECRET = 'your-secret-key';


app.use(express.json());
app.use(require('cors')());

const userDbPath = './data/userdB.json';
const gamesDbPath = './data/gamesdB.json';

const saveUsers = (users) => {
    try {
        fs.writeFileSync(userDbPath, JSON.stringify(users, null, 2));
    } catch (error) {
        console.error('Error saving user database:', error);
    }
};

const loadUsers = () => {
    try {
        if (fs.existsSync(userDbPath)) {
            const userINFO = fs.readFileSync(userDbPath);
            return JSON.parse(userINFO.toString()); 
        }
    } catch (error) {
        console.error('Error reading user database:', error);
    }
    return [
        {
            id: 1,
            username: 'admin',
            password: bcrypt.hashSync('admin', 8),
            email: 'admin@example.com'
        }
    ];
};

const saveSessions = (gameSession) =>{
    try{
        fs.writeFileSync(gamesDbPath,JSON.stringify(gameSession,null,2));
    }catch{
        console.error('Error saving game session:', error);
    }
};

const loadSessions = () => {
    try{
        if(fs.existsSync(gamesDbPath)){
            const gameSessions = fs.readFileSync(gamesDbPath);
            return JSON.parse(gameSessions.toString());
        }
    }catch(error){
        console.error("Error loading game sessions: ", error);
    }
    return [];
};

let users = loadUsers();

let gameSessions = loadSessions();


const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Authentication required' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        console.log('Decoded token:', decoded);
        req.user = {
            id: decoded.id,
            username: decoded.username
        };
        next();
    } catch (error) {
        console.error('Token verification error:', error);
        return res.status(403).json({ message: 'Invalid token' });
    }
};

app.get('/',(req,res)=>{
    res.redirect('/test');
});

app.get('/test',(req,res)=>{
    res.send("Server is Workiiiiiiniginiginiginiging!!!!\n\n");
    console.log(users);
    console.log(loadUsers());
    
});

app.get('/test/games', (req,res) => {
    res.send(loadSessions());
});

app.get('/test/users', (req,res) => {
    res.send(loadUsers());
});

app.post('/api/auth/register', (req, res) => {
    try {
        const { username, password, email } = req.body;
        
        if (!username || !password || !email) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        
        if (users.find(u => u.username === username)) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        const userId = users.length + 1;
        const hashedPassword = bcrypt.hashSync(password, 8);
        const user = {
            id: userId,
            username,
            password: hashedPassword,
            email
        };
        
        users.push(user);
        saveUsers(users);
        console.log('Created user:', { id: user.id, username: user.username });
        const token = jwt.sign(
            { id: user.id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            message: 'User registered successfully',
            token,
            userId: user.id,
            username: user.username
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/auth/login', (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        const user = users.find(u => u.username === username);
        console.log('Login attempt:', { username, foundUser: !!user });

        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log('User logged in:', { id: user.id, username: user.username });

        res.json({
            token,
            userId: user.id,
            username: user.username
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/games/create', authenticateToken, (req, res) => {
    try {
        const { location, time, sport } = req.body;
        
        if (!location || !time || !sport) {
            return res.status(400).json({ message: 'Location, time and sport are required' });
        }

        if (new Date(time) < new Date()) {
            return res.status(400).json({ message: 'Cannot create game in the past' });
        }

        const gameId = loadSessions().length + 1;
        const gameSession = {
            id: gameId,
            location,
            time,
            sport,
            creatorId: req.user.id,
            creatorUsername: req.user.username,
            participants: [{ 
                id: req.user.id, 
                username: req.user.username 
            }] 
        };
        
        console.log('Creating game:', gameSession);
        gameSessions.push(gameSession);
        saveSessions(gameSessions);
        res.status(201).json(gameSession);
    } catch (error) {
        console.error('Create game error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/games', authenticateToken, (req, res) => {
    try {
        const now = new Date();
        const activeGames = loadSessions()  // BURADA HATA CIKABILIR
            .filter(game => new Date(game.time) > now)
            .map(game => ({
                ...game,
                isCreator: game.creatorId === req.user.id,
                participantsCount: game.participants.length
            }));

        console.log('Sending games for user:', {
            userId: req.user.id,
            gamesCount: activeGames.length
        });

        res.json(activeGames);
    } catch (error) {
        console.error('Get games error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.delete('/api/games/:gameId', authenticateToken, (req, res) => {
    try {
        const gameId = parseInt(req.params.gameId);
        console.log('Delete request:', {
            gameId,
            userId: req.user.id
        });

        const gameIndex = gameSessions.findIndex(g => g.id === gameId);

        if (gameIndex === -1) {
            return res.status(404).json({ message: 'Game not found' });
        }

        const game = gameSessions[gameIndex];
        console.log('Game to delete:', {
            gameId: game.id,
            creatorId: game.creatorId,
            requestUserId: req.user.id
        });

        if (game.creatorId !== req.user.id) {
            return res.status(403).json({ message: 'Only the creator can delete the game' });
        }

        gameSessions.splice(gameIndex, 1);
        res.json({ message: 'Game deleted successfully' });
    } catch (error) {
        console.error('Delete game error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/games/:gameId/participants', authenticateToken, (req, res) => {
    try {
        const gameId = parseInt(req.params.gameId);
        console.log('Fetching participants for game:', gameId);
        const game = gameSessions.find(g => g.id === gameId);

        if (!game) {
            console.log('Game not found:', gameId);
            return res.status(404).json({ message: 'Game not found' });
        }

        console.log('Participants:', game.participants);
        res.json(game.participants);
    } catch (error) {
        console.error('Get participants error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/games/:gameId/attendance', authenticateToken, (req, res) => {
    try {
        const gameId = parseInt(req.params.gameId);
        console.log('Checking attendance for game:', gameId, 'user:', req.user.id);
        const game = gameSessions.find(g => g.id === gameId);

        if (!game) {
            console.log('Game not found:', gameId);
            return res.status(404).json({ message: 'Game not found' });
        }

        const isAttending = game.participants.some(p => p.id === req.user.id);
        console.log('Attendance status:', { gameId, userId: req.user.id, isAttending });
        res.json({ isAttending });
    } catch (error) {
        console.error('Check attendance error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/games/:gameId/attendance', authenticateToken, (req, res) => {
    try {
        const gameId = parseInt(req.params.gameId);
        console.log('Joining game:', gameId, 'user:', req.user.id);
        const game = gameSessions.find(g => g.id === gameId);

        if (!game) {
            console.log('Game not found:', gameId);
            return res.status(404).json({ message: 'Game not found' });
        }

        if (game.participants.some(p => p.id === req.user.id)) {
            console.log('User already attending:', req.user.id);
            return res.status(400).json({ message: 'Already attending this game' });
        }

        game.participants.push({
            id: req.user.id,
            username: req.user.username
        });
        console.log('User joined game successfully:', { gameId, userId: req.user.id });
        res.json({ message: 'Successfully joined the game' });
    } catch (error) {
        console.error('Join game error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.delete('/api/games/:gameId/attendance', authenticateToken, (req, res) => {
    try {
        const gameId = parseInt(req.params.gameId);
        const game = gameSessions.find(g => g.id === gameId);

        if (!game) {
            return res.status(404).json({ message: 'Game not found' });
        }

        if (game.creatorId === req.user.id) {
            return res.status(400).json({ message: 'Creator cannot leave the game' });
        }

        const participantIndex = game.participants.findIndex(p => p.id === req.user.id);
        if (participantIndex === -1) {
            return res.status(400).json({ message: 'Not attending this game' });
        }

        game.participants.splice(participantIndex, 1);
        res.json({ message: 'Successfully left the game' });
    } catch (error) {
        console.error('Leave game error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Server is accessible at:`);
    console.log(`- Local: http://localhost:${PORT}`);
    console.log(`- Network: http://YOUR_IP:${PORT}`);
}); 

const http = require('http');
const os = require('os');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Hello, World!\n');
});
