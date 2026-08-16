import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
});

let isRefreshing = false;
let pendingRequests = [];

// Handles ProblemDetail normalisation + silent token refresh on 401.
api.interceptors.response.use(
    res => res,
    async err => {
        if (err.response?.data?.detail && !err.response.data.message) {
            err.response.data.message = err.response.data.detail;
        }

        const originalRequest = err.config;
        const status = err.response?.status;
        const url = originalRequest?.url ?? '';

        const PUBLIC_PATHS = ['/login', '/register', '/verify-email', '/email-verified'];
        const onPublicPage = PUBLIC_PATHS.some(p => window.location.pathname.startsWith(p));

        if (
            status === 401 &&
            !originalRequest._retry &&
            !url.includes('/auth/refresh') &&
            !url.includes('/auth/login') &&
            !url.includes('/auth/me') &&
            !onPublicPage
        ) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    pendingRequests.push({ resolve, reject });
                })
                    .then(() => api(originalRequest))
                    .catch(e => Promise.reject(e));
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                await api.post('/auth/refresh');
                pendingRequests.forEach(p => p.resolve());
                pendingRequests = [];
                return api(originalRequest);
            } catch {
                pendingRequests.forEach(p => p.reject());
                pendingRequests = [];
                window.location.href = '/login';
                return Promise.reject(err);
            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(err);
    }
);

// Auth
export const register = payload => api.post("/auth/register", payload).then(res => res.data);
export const login = payload => api.post("/auth/login", payload).then(res => res.data);
export const logout = () => api.delete("/auth/logout");
export const refreshToken = () => api.post("/auth/refresh").then(res => res.data);
export const getUser = () => api.get("/auth/me").then(res => res.data);
export const updateMe = payload => api.put("/users/me", payload).then(res => res.data);
export const verifyEmail = ({ email, code }) => api.post("/auth/verify-email", { email, code }).then(res => res.data);
export const resendVerification = email => api.post("/auth/resend-verification", { email });

// Teams
export const getTeams = group => api.get("/teams", { params: group ? { group } : {} }).then(res => res.data);
export const getTeamById = id => api.get(`/teams/${id}`).then(res => res.data);

// Matches
export const getMatches = params => api.get("/matches", { params }).then(res => res.data);
export const getMatchById = id => api.get(`/matches/${id}`).then(res => res.data);

// Players
export const getPlayers = params => api.get("/players", { params }).then(res => res.data);
export const getPlayerById = id => api.get(`/players/${id}`).then(res => res.data);

// Leaderboard
export const getLeaderboard = () => api.get("/leaderboard").then(res => res.data);

// Predictions
export const getMatchPredictions = matchId => api.get("/predictions", { params: { matchId } }).then(res => res.data);
export const getMyPredictions = () => api.get("/predictions/me").then(res => res.data);
export const createPrediction = payload => api.post("/predictions", payload).then(res => res.data);
export const updatePrediction = (id, payload) => api.put(`/predictions/${id}`, payload).then(res => res.data);

// Admin — Users
export const adminGetUsers = (page = 0, size = 20) =>
    api.get("/admin/users", { params: { page, size } }).then(res => res.data);
export const adminUpdateUser = (id, payload) =>
    api.patch(`/admin/users/${id}`, payload).then(res => res.data);
export const adminDeleteUser = id => api.delete(`/admin/users/${id}`);

// Admin — Matches
export const adminUpdateMatch = (id, payload) =>
    api.patch(`/admin/matches/${id}`, payload).then(res => res.data)

// Stadiums (public)
export const getStadiums = () => api.get('/stadiums').then(res => res.data);

// Admin — Leaderboard
export const recalculateLeaderboard = () =>
    api.post('/admin/leaderboard/recalculate');

// Favorites — teams
export const getFavoriteTeams   = ()  => api.get('/favorites/teams').then(r => r.data)
export const addFavoriteTeam    = id  => api.post(`/favorites/teams/${id}`)
export const removeFavoriteTeam = id  => api.delete(`/favorites/teams/${id}`)

// Favorites — players
export const getFavoritePlayers   = ()  => api.get('/favorites/players').then(r => r.data)
export const addFavoritePlayer    = id  => api.post(`/favorites/players/${id}`)
export const removeFavoritePlayer = id  => api.delete(`/favorites/players/${id}`)

// Community stats (public)
export const getCommunityStats = () => api.get('/community/stats').then(r => r.data)

// Community posts
export const getCommunityPosts  = ()       => api.get('/community/posts').then(r => r.data)
export const createCommunityPost = body    => api.post('/community/posts', { body }).then(r => r.data)
export const deleteCommunityPost = id      => api.delete(`/community/posts/${id}`)

// Tournament predictions (public)
export const getAllTournamentPredictions  = ()      => api.get('/tournament-predictions/all').then(r => r.data)

// My tournament prediction (auth)
export const getMyTournamentPrediction    = ()      => api.get('/tournament-predictions/me').then(r => r.data)
export const createTournamentPrediction   = payload => api.post('/tournament-predictions', payload).then(r => r.data)
export const updateTournamentPrediction   = payload => api.put('/tournament-predictions', payload).then(r => r.data)

// Comments
export const getComments    = params      => api.get('/comments', { params }).then(res => res.data);
export const createComment  = payload     => api.post('/comments', payload).then(res => res.data);
export const updateComment  = (id, body)  => api.put(`/comments/${id}`, { body }).then(res => res.data);
export const deleteComment  = id          => api.delete(`/comments/${id}`);
export const likeComment    = id          => api.post(`/comments/${id}/likes`);
export const unlikeComment  = id          => api.delete(`/comments/${id}/likes`);
