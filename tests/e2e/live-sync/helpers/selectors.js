const RX = {
  loginTrigger: /Zaloguj się|Log in|Zaloguj|Login/i,
  logout: /Wyloguj|Log out/i,
  username: /Nazwa użytkownika|Username|Email/i,
  password: /Hasło|Password/i,
  loginSubmit: /^Zaloguj$|^Log in$|^Sign in$/i,
  myTab: /(?:📖\s*)?(Moje|My)/i,
  discoverTab: /(?:🌍\s*)?(Odkryj|Discover)/i,
  addButton: /^(?:\+\s*(Dodaj|Add)|\+)$/i,
  addManualChoice: /Dodaj ręcznie|Add manually/i,
  titleField: /Tytuł PL|Title/i,
  ingredientName: /Nazwa|Name/i,
  ingredientAmount: /Ilość|Amount/i,
  firstStep: /Krok 1|Step 1/i,
  saveRecipe: /Zapisz przepis|Save recipe/i,
  openRecipePrefix: /Open recipe/i,
  shopToggle: /Dodaj do listy|Add to list|✓\s*W liście|✓\s*In list/i,
  shopInList: /✓\s*W liście|✓\s*In list/i,
  cartButton: /🛒/i,
  commentInput: /Komentarz\.\.\.|Comment\.\.\./i,
  sendComment: /Wyślij|Send/i,
  favToggle: /☆\s*Zapisz|★\s*Zapisane|☆\s*Save|★\s*Saved/i,
};

function esc(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getRegex() {
  return RX;
}

export function loginButton(page) {
  return page.getByRole('button', { name: RX.loginTrigger }).first();
}

export function logoutButton(page) {
  return page.getByTestId('e2e-header-logout').or(page.getByRole('button', { name: RX.logout })).first();
}

export function usernameInput(page) {
  return page.locator(
    'input[placeholder*="Nazwa użytkownika" i], input[placeholder*="Username" i], input[placeholder*="Email" i], input[aria-label*="Nazwa użytkownika" i], input[aria-label*="Username" i], input[aria-label*="Email" i]',
  ).first();
}

export function passwordInput(page) {
  return page.locator(
    'input[type="password"], input[placeholder*="Hasło" i], input[placeholder*="Password" i], input[aria-label*="Hasło" i], input[aria-label*="Password" i]',
  ).first();
}

export function loginSubmitButton(page) {
  return page.getByRole('button', { name: RX.loginSubmit }).first();
}

export function myTabButton(page) {
  return page
    .getByTestId('e2e-nav-my')
    .or(page.locator('nav button').filter({ hasText: /Moje|My/i }))
    .first();
}

export function discoverTabButton(page) {
  return page.locator('nav button').filter({ hasText: /Odkryj|Discover/i }).first();
}

export function addRecipeButton(page) {
  return page
    .getByTestId('e2e-fab-add')
    .or(page.getByTitle(/^\+\s*(Dodaj|Add)/))
    .or(
      page.locator(
        'button:has-text("Dodaj"), button:has-text("Add"), button:has-text("+"), [role="button"]:has-text("+"), [aria-label*="Dodaj" i], [aria-label*="Add" i]',
      ),
    )
    .first();
}

export function addManualButton(page) {
  return page.getByRole('button', { name: RX.addManualChoice }).first();
}

export function manualTitleInput(page) {
  return page.getByPlaceholder(RX.titleField).first();
}

export function manualIngredientNameInput(page) {
  return page.getByPlaceholder(RX.ingredientName).first();
}

export function manualIngredientAmountInput(page) {
  return page.getByPlaceholder(RX.ingredientAmount).first();
}

export function manualFirstStepInput(page) {
  return page.getByPlaceholder(RX.firstStep).first();
}

export function saveRecipeButton(page) {
  return page.getByRole('button', { name: RX.saveRecipe }).first();
}

export function recipeCardButton(page, recipeTitle) {
  return page
    .getByRole('button', { name: new RegExp(`Open recipe\\s+${esc(recipeTitle)}`, 'i') })
    .first();
}

export function anyRecipeCardButtons(page) {
  return page.getByRole('button', { name: RX.openRecipePrefix });
}

export function shoppingToggleButton(page) {
  return page
    .locator(
      'button:visible:has-text("Dodaj do listy"), button:visible:has-text("Add to list"), button:visible:has-text("W liście"), button:visible:has-text("In list"), button:visible[aria-label*="Dodaj do listy" i], button:visible[aria-label*="Add to list" i]',
    )
    .first();
}

export function cartButton(page) {
  return page.getByRole('button', { name: RX.cartButton }).first();
}

export function commentInput(page) {
  return page.getByPlaceholder(RX.commentInput).first();
}

export function sendCommentButton(page) {
  return page.getByRole('button', { name: RX.sendComment }).first();
}

export function favoriteToggleButton(page) {
  return page
    .locator(
      'button:visible:has-text("☆ Zapisz"), button:visible:has-text("★ Zapisane"), button:visible:has-text("☆ Save"), button:visible:has-text("★ Saved"), button:visible[aria-label*="Zapisz" i], button:visible[aria-label*="Saved" i], button:visible[aria-label*="Save" i]',
    )
    .first();
}

export function discoverRecipesTabButton(page) {
  return page.locator('button').filter({ hasText: /Przepisy|Recipes/i }).first();
}
