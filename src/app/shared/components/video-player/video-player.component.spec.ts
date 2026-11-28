import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';

import { VideoEmbedLink } from '@shared/utils/video-embed.utils';

import { VideoPlayerComponent } from './video-player.component';

describe('VideoPlayerComponent', () => {
  let component: VideoPlayerComponent;
  let componentRef: ComponentRef<VideoPlayerComponent>;
  let fixture: ComponentFixture<VideoPlayerComponent>;
  let sanitizer: DomSanitizer;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VideoPlayerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(VideoPlayerComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    sanitizer = TestBed.inject(DomSanitizer);
  });

  it('should render HTML5 <video> element for HTML5_VIDEO player_type', () => {
    const mp4Link: VideoEmbedLink = {
      url: 'https://cdn.example.com/demo.mp4',
      embed_url: 'https://cdn.example.com/demo.mp4',
      player_type: 'HTML5_VIDEO',
      label: 'Demo MP4'
    };
    componentRef.setInput('link', mp4Link);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const videoEl = host.querySelector('video');
    expect(videoEl).toBeTruthy();
    expect(videoEl?.getAttribute('src')).toBe('https://cdn.example.com/demo.mp4');
    expect(videoEl?.hasAttribute('controls')).toBe(true);
    expect(videoEl?.hasAttribute('playsinline')).toBe(true);
    expect(videoEl?.getAttribute('preload')).toBe('metadata');
    expect(host.querySelector('iframe')).toBeNull();
  });

  it('should render sanitized <iframe> for allow-listed EMBED_IFRAME embed_url', () => {
    const bypassSpy = jest.spyOn(sanitizer, 'bypassSecurityTrustResourceUrl');
    const ytLink: VideoEmbedLink = {
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      embed_url: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      player_type: 'EMBED_IFRAME',
      portal: 'YOUTUBE',
      label: 'Demo YouTube'
    };
    componentRef.setInput('link', ytLink);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const iframeEl = host.querySelector('iframe');
    expect(iframeEl).toBeTruthy();
    expect(iframeEl?.getAttribute('loading')).toBe('lazy');
    expect(iframeEl?.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
    expect(iframeEl?.hasAttribute('allowfullscreen')).toBe(true);
    expect(bypassSpy).toHaveBeenCalledTimes(1);
    expect(bypassSpy).toHaveBeenCalledWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });

  it('should fallback to EXTERNAL_ONLY and never call bypassSecurityTrustResourceUrl when EMBED_IFRAME embed_url is untrusted', () => {
    const bypassSpy = jest.spyOn(sanitizer, 'bypassSecurityTrustResourceUrl');
    const untrustedLink: VideoEmbedLink = {
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      embed_url: 'https://untrusted-xss.example.com/embed/payload',
      player_type: 'EMBED_IFRAME',
      label: 'Untrusted Embed'
    };
    componentRef.setInput('link', untrustedLink);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(component.playbackMode()).toBe('EXTERNAL_ONLY');
    expect(bypassSpy).not.toHaveBeenCalled();
    expect(host.querySelector('iframe')).toBeNull();

    const anchor = host.querySelector('a');
    expect(anchor).toBeTruthy();
    expect(anchor?.getAttribute('href')).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(anchor?.getAttribute('target')).toBe('_blank');
    expect(anchor?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(anchor?.textContent).toContain('Ver video externo');
  });

  it('should render external link button for EXTERNAL_ONLY player_type', () => {
    const extLink: VideoEmbedLink = {
      url: 'https://fb.watch/abc123/',
      embed_url: null,
      player_type: 'EXTERNAL_ONLY',
      portal: 'FACEBOOK',
      label: 'Video en Facebook'
    };
    componentRef.setInput('link', extLink);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('iframe')).toBeNull();
    expect(host.querySelector('video')).toBeNull();
    const anchor = host.querySelector('a');
    expect(anchor).toBeTruthy();
    expect(anchor?.getAttribute('href')).toBe('https://fb.watch/abc123/');
    expect(anchor?.textContent).toContain('Ver video externo');
  });

  it('should not bind dangerous javascript: href in EXTERNAL_ONLY fallback', () => {
    const badLink: VideoEmbedLink = {
      url: 'javascript:alert(document.cookie)',
      embed_url: null,
      player_type: 'EXTERNAL_ONLY',
      label: 'Malicious Link'
    };
    componentRef.setInput('link', badLink);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('a')).toBeNull();
    expect(host.textContent).toContain('no cumple con un formato HTTP/HTTPS válido');
  });
});
