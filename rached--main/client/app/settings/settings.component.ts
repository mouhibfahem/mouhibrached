import { Component, inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { User } from '../shared/models/user.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent {
  siteName = 'Ma Boutique';

  auth = inject(AuthService);
  userService = inject(UserService);

  // Profile fields
  displayName = '';
  email = '';
  newPassword = '';
  confirmPassword = '';

  // Theme
  darkMode = false;

  constructor() {
    this.loadUser();
    // load simple local siteName if present (easy for users)
    const storedSite = localStorage.getItem('siteName');
    if (storedSite) { this.siteName = storedSite; }
    this.darkMode = localStorage.getItem('theme') === 'dark';
    this.applyTheme();
  }

  private loadUser(): void {
    if (this.auth.loggedIn && this.auth.currentUser) {
      this.displayName = this.auth.currentUser.username || '';
      this.email = this.auth.currentUser.email || '';
    }
  }

  toggleDarkMode(): void {
    this.darkMode = !this.darkMode;
    localStorage.setItem('theme', this.darkMode ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    if (this.darkMode) {
      document.body.classList.add('theme-dark');
    } else {
      document.body.classList.remove('theme-dark');
    }
  }

  saveProfile(): void {
    if (!this.auth.loggedIn || !this.auth.currentUser) {
      alert('Connectez-vous d\'abord');
      return;
    }

    if (this.newPassword && this.newPassword !== this.confirmPassword) {
      alert('Les mots de passe ne correspondent pas');
      return;
    }

    const updated: User = { ...this.auth.currentUser } as User;
    updated.username = this.displayName;
    if (this.newPassword) {
      updated.password = this.newPassword;
    }

    this.userService.editUser(updated).subscribe({ next: () => {
      // Update local auth user
      this.auth.setCurrentUser(updated as any);
      alert('Profil mis à jour');
      this.newPassword = '';
      this.confirmPassword = '';
    }, error: () => {
      alert('Erreur lors de la mise à jour');
    } });
  }

  // Simple, local-only helpers (easy for you):
  saveSiteNameLocal(): void {
    localStorage.setItem('siteName', this.siteName);
    alert('Nom du site enregistré localement');
  }

  saveAdminLocal(): void {
    if (this.newPassword && this.newPassword !== this.confirmPassword) {
      alert('Les mots de passe ne correspondent pas');
      return;
    }

    const localAdmin = {
      username: this.displayName,
      password: this.newPassword || null
    };

    localStorage.setItem('localAdmin', JSON.stringify(localAdmin));
    this.newPassword = '';
    this.confirmPassword = '';
    alert('Informations admin enregistrées localement. Pour sauver sur le serveur, connectez‑vous et utilisez Enregistrer.');
  }
}
