// @vitest-environment happy-dom

import { describe, expect, it } from 'vitest';
import Diagram from '../../utils/diagram/plantuml';

describe('current injection review — PlantUML HTML injection (delete this directory when fixed)', () => {
    it('treats the configured server as one URL attribute instead of HTML markup', () => {
        const injectedServer
            = 'https://plantuml.example"><img data-injected="true" src="https://attacker.example/collect';
        const diagram = Diagram.parse('@startuml\nA -> B\n@enduml', injectedServer);
        const container = document.createElement('div');

        diagram.insertImgElement(container);

        expect(container.querySelector('[data-injected="true"]')).toBeNull();
        expect(container.querySelectorAll('img')).toHaveLength(1);
    });
});
