let currentUser = null;

function setCurrentUser(user) {
  currentUser = user;
}

function getCurrentUser() {
  return currentUser;
}

function assertAdmin() {
  if (!currentUser?.isAdmin) {
    throw new Error('Acesso restrito ao administrador.');
  }
}

module.exports = { setCurrentUser, getCurrentUser, assertAdmin };
