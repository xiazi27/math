// 可视化组件渲染器

import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useTranslation } from 'react-i18next';
import { Badge } from '../ui/badge';
import type { VisualizationComponent } from '../../lib/types';

interface VisualComponentProps {
  component: VisualizationComponent;
}

export function VisualComponent({ component }: VisualComponentProps) {
  const { t } = useTranslation();
  const typeLabel = {
    image: '图像',
    'python-plot': 'Python绘图',
    'js-plot': 'JS绘图',
    interactive: '交互组件',
  };

  return (
    <Card className="my-4 border-dashed">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-sm">{component.title || '可视化组件'}</CardTitle>
          <Badge variant="outline" className="text-xs">
            {typeLabel[component.type] || component.type}
          </Badge>
        </div>
        {component.description && (
          <p className="text-xs text-muted-foreground">{component.description}</p>
        )}
      </CardHeader>
      <CardContent>
        {component.type === 'image' && component.imageUrl ? (
          <img
            src={component.imageUrl}
            alt={component.title || '可视化'}
            className="w-full max-h-80 object-contain rounded-lg border"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}

        {component.type.startsWith('python') || component.type.startsWith('js') ? (
          <div className="space-y-2">
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-60">
              <code>{component.code || '# 可视化代码占位\n# ' + (component.language || 'python') + ' code will render here\nimport matplotlib.pyplot as plt\n\ndef f(x):\n    return x**2\n\n# Plot will be generated server-side'}</code>
            </pre>
            <div className="flex items-center justify-center bg-muted/50 rounded-lg p-8 border border-dashed">
              <div className="text-center">
                <div className="text-3xl mb-2">
                  {component.type === 'python-plot' ? '📊' : '📈'}
                </div>
                <p className="text-sm text-muted-foreground">
                  可视化预览区域（{component.language || 'python'} / {component.libraries?.join(', ') || 'matplotlib'}）
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  服务端渲染后显示
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {component.type === 'interactive' ? (
          <div className="flex items-center justify-center bg-muted/50 rounded-lg p-8 border border-dashed">
            <div className="text-center">
              <div className="text-3xl mb-2">🎮</div>
              <p className="text-sm text-muted-foreground">
                交互式可视化组件占位
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {component.title || '需要浏览器渲染的交互内容'}
              </p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
