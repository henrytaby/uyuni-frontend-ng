import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SigninFormComponent } from './signin-form.component';

describe('SigninFormComponent', () => {
  let component: SigninFormComponent;
  let fixture: ComponentFixture<SigninFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SigninFormComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(SigninFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty credentials and invalid form', () => {
    expect(component.username()).toBe('');
    expect(component.password()).toBe('');
    expect(component.isFormValid()).toBe(false);
  });

  it('should consider form valid only when both username and password are provided', () => {
    component.username.set('admin');
    component.password.set('');
    expect(component.isFormValid()).toBe(false);

    component.username.set('   ');
    component.password.set('secret');
    expect(component.isFormValid()).toBe(false);

    component.username.set('admin');
    component.password.set('secret');
    expect(component.isFormValid()).toBe(true);
  });

  it('should set local error when submitting with invalid fields', () => {
    const signInSpy = jest.fn();
    component.signIn.subscribe(signInSpy);

    component.username.set('');
    component.password.set('');
    component.onSignIn();

    expect(component.localError()).toBe('Por favor, ingrese su usuario y contraseña.');
    expect(signInSpy).not.toHaveBeenCalled();
  });

  it('should emit signIn event when form is valid', () => {
    const signInSpy = jest.fn();
    component.signIn.subscribe(signInSpy);

    component.username.set('testuser');
    component.password.set('password123');

    component.onSignIn();

    expect(signInSpy).toHaveBeenCalledWith({
      username: 'testuser',
      password: 'password123'
    });
    expect(component.localError()).toBeNull();
  });

  it('should not emit signIn if isLoading is true', () => {
    const signInSpy = jest.fn();
    component.signIn.subscribe(signInSpy);

    fixture.componentRef.setInput('isLoading', true);
    component.username.set('testuser');
    component.password.set('password123');

    component.onSignIn();

    expect(signInSpy).not.toHaveBeenCalled();
  });

  it('should clear local error and emit errorCleared on clearError()', () => {
    const errorClearedSpy = jest.fn();
    component.errorCleared.subscribe(errorClearedSpy);

    component.localError.set('Error previo');
    component.clearError();

    expect(component.localError()).toBeNull();
    expect(errorClearedSpy).toHaveBeenCalled();
  });
});
